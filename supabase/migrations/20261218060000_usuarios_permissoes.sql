-- Lote 6: usuários criados pelo próprio sistema e permissões por módulo.
--
-- Cada perfil guarda em "permissoes" o nível de cada módulo:
--   {"total": true}                       → acesso total (cria usuários e mexe nas configurações)
--   {"estoque": "editar", "buzios": "ver"} → edita o estoque, só vê os búzios, não vê o resto
-- A Iyá (papel 'iya') tem sempre acesso total, e só ela vê os ewós.

alter table public.perfis add column permissoes jsonb not null default '{}';

-- Quem já era administrador continua com acesso total.
update public.perfis set permissoes = '{"total": true}' where papel = 'admin';

-- Pode ver (ou editar) o módulo?
create or replace function public.pode(modulo text, nivel text default 'ver')
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((
    select p.papel = 'iya'
        or coalesce((p.permissoes ->> 'total')::boolean, false)
        or (nivel = 'ver' and p.permissoes ->> modulo in ('ver', 'editar'))
        or (nivel = 'editar' and p.permissoes ->> modulo = 'editar')
      from public.perfis p
     where p.id = auth.uid()
  ), false)
$$;

-- Acesso total: a Iyá ou quem recebeu "total".
create or replace function public.eh_gestor()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.pode('total', 'editar') $$;

-- ---------------------------------------------------------------------------
-- Troca as políticas "equipe gerencia ..." por políticas por módulo.
create or replace function public._aplicar_modulo(tabela text, antiga text, modulo text)
returns void language plpgsql as $$
begin
  execute format('drop policy if exists %I on public.%I', antiga, tabela);
  execute format('create policy "ver (%s)" on public.%I for select to authenticated using (public.pode(%L, ''ver''))', modulo, tabela, modulo);
  execute format('create policy "incluir (%s)" on public.%I for insert to authenticated with check (public.pode(%L, ''editar''))', modulo, tabela, modulo);
  execute format('create policy "alterar (%s)" on public.%I for update to authenticated using (public.pode(%L, ''editar'')) with check (public.pode(%L, ''editar''))', modulo, tabela, modulo, modulo);
  execute format('create policy "apagar (%s)" on public.%I for delete to authenticated using (public.pode(%L, ''editar''))', modulo, tabela, modulo);
end
$$;

select public._aplicar_modulo('registros',             'equipe gerencia registros',     'filhos');
select public._aplicar_modulo('obrigacoes_pagas',      'equipe gerencia obrigacoes',    'filhos');
select public._aplicar_modulo('mensalidades',          'equipe gerencia mensalidades',  'financas');
select public._aplicar_modulo('contas_fixas',          'equipe gerencia contas fixas',  'financas');
select public._aplicar_modulo('compras_filhos',        'equipe gerencia compras',       'financas');
select public._aplicar_modulo('compras_filhos_partes', 'equipe gerencia partes',        'financas');
select public._aplicar_modulo('eventos',               'equipe gerencia eventos',       'agenda');
select public._aplicar_modulo('clientes',              'equipe gerencia clientes',      'buzios');
select public._aplicar_modulo('jogos',                 'equipe gerencia jogos',         'buzios');
select public._aplicar_modulo('festas',                'equipe gerencia festas',        'festas');
select public._aplicar_modulo('contribuicoes',         'equipe gerencia contribuicoes', 'festas');
select public._aplicar_modulo('almoxarifados',         'equipe gerencia almoxarifados', 'estoque');
select public._aplicar_modulo('itens',                 'equipe gerencia itens',         'estoque');
select public._aplicar_modulo('movimentos',            'equipe gerencia movimentos',    'estoque');

drop function public._aplicar_modulo(text, text, text);

-- Filhos: os nomes aparecem em vários módulos (festas, búzios, agenda),
-- então toda a equipe lê o cadastro; só quem edita o módulo Filhos altera.
drop policy if exists "equipe gerencia filhos" on public.filhos;
create policy "equipe le filhos" on public.filhos for select to authenticated using (public.eh_equipe());
create policy "incluir (filhos)" on public.filhos for insert to authenticated with check (public.pode('filhos', 'editar'));
create policy "alterar (filhos)" on public.filhos for update to authenticated using (public.pode('filhos', 'editar')) with check (public.pode('filhos', 'editar'));
create policy "apagar (filhos)" on public.filhos for delete to authenticated using (public.pode('filhos', 'editar'));

-- Caixa: as finanças veem tudo. Festas vê e lança só o que é dela.
-- O estoque pode lançar a compra que registrou (origem 'estoque').
drop policy if exists "equipe gerencia lancamentos" on public.lancamentos;
create policy "ver lancamentos" on public.lancamentos for select to authenticated
  using (public.pode('financas') or (origem in ('festa', 'festa_custo') and public.pode('festas')));
create policy "incluir lancamentos" on public.lancamentos for insert to authenticated
  with check (
    public.pode('financas', 'editar')
    or (origem in ('festa', 'festa_custo') and public.pode('festas', 'editar'))
    or (origem = 'estoque' and public.pode('estoque', 'editar'))
  );
create policy "alterar lancamentos" on public.lancamentos for update to authenticated
  using (public.pode('financas', 'editar')) with check (public.pode('financas', 'editar'));
create policy "apagar lancamentos" on public.lancamentos for delete to authenticated
  using (public.pode('financas', 'editar') or (origem in ('festa', 'festa_custo') and public.pode('festas', 'editar')));

-- Configurações: quem tem acesso total altera.
drop policy if exists "so a iya altera a config" on public.config;
create policy "gestor altera a config" on public.config for update to authenticated
  using (public.eh_gestor()) with check (public.eh_gestor());

-- ---------------------------------------------------------------------------
-- Gestão de usuários (sem precisar abrir o Supabase).

create or replace function public.criar_usuario(p_email text, p_senha text, p_nome text, p_permissoes jsonb)
returns uuid
language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if not public.eh_gestor() then raise exception 'Só quem tem acesso total pode criar usuários.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  if length(coalesce(p_senha, '')) < 8 then raise exception 'A senha precisa ter pelo menos 8 caracteres.'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'Já existe um usuário com este e-mail.'; end if;
  if coalesce((p_permissoes ->> 'total')::boolean, false) and not public.eh_iya() then
    raise exception 'Só a Iyá pode dar acesso total.';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_senha, gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', jsonb_build_object('nome', p_nome), now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());

  -- O gatilho ao_criar_usuario já criou o perfil; completa aqui.
  update public.perfis set nome = nullif(trim(p_nome), ''), papel = 'admin', permissoes = coalesce(p_permissoes, '{}') where id = v_id;
  return v_id;
end
$$;

create or replace function public.salvar_usuario(p_id uuid, p_nome text, p_permissoes jsonb)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.eh_gestor() then raise exception 'Só quem tem acesso total pode alterar usuários.'; end if;
  if exists (select 1 from public.perfis where id = p_id and papel = 'iya') and not public.eh_iya() then
    raise exception 'Só a Iyá altera o próprio cadastro.';
  end if;
  if coalesce((p_permissoes ->> 'total')::boolean, false) and not public.eh_iya()
     and not exists (select 1 from public.perfis where id = p_id and coalesce((permissoes ->> 'total')::boolean, false)) then
    raise exception 'Só a Iyá pode dar acesso total.';
  end if;
  update public.perfis
     set nome = nullif(trim(p_nome), ''),
         permissoes = case when papel = 'iya' then permissoes else coalesce(p_permissoes, '{}') end,
         papel = case when papel = 'membro' then 'admin' else papel end
   where id = p_id;
end
$$;

create or replace function public.definir_senha(p_id uuid, p_senha text)
returns void
language plpgsql security definer set search_path = public, extensions
as $$
begin
  if not public.eh_gestor() then raise exception 'Só quem tem acesso total pode trocar senhas.'; end if;
  if length(coalesce(p_senha, '')) < 8 then raise exception 'A senha precisa ter pelo menos 8 caracteres.'; end if;
  if exists (select 1 from public.perfis where id = p_id and papel = 'iya') and not public.eh_iya() then
    raise exception 'Só a Iyá troca a própria senha.';
  end if;
  update auth.users set encrypted_password = crypt(p_senha, gen_salt('bf')), updated_at = now() where id = p_id;
end
$$;

create or replace function public.excluir_usuario(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.eh_gestor() then raise exception 'Só quem tem acesso total pode remover usuários.'; end if;
  if p_id = auth.uid() then raise exception 'Você não pode remover o seu próprio acesso.'; end if;
  if exists (select 1 from public.perfis where id = p_id and papel = 'iya') then raise exception 'O acesso da Iyá não pode ser removido.'; end if;
  delete from auth.users where id = p_id;  -- o perfil sai junto
end
$$;

revoke execute on function public.criar_usuario(text, text, text, jsonb) from public, anon;
revoke execute on function public.salvar_usuario(uuid, text, jsonb) from public, anon;
revoke execute on function public.definir_senha(uuid, text) from public, anon;
revoke execute on function public.excluir_usuario(uuid) from public, anon;
grant execute on function public.criar_usuario(text, text, text, jsonb) to authenticated;
grant execute on function public.salvar_usuario(uuid, text, jsonb) to authenticated;
grant execute on function public.definir_senha(uuid, text) to authenticated;
grant execute on function public.excluir_usuario(uuid) to authenticated;
