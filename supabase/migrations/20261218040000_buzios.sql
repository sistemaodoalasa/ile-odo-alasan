-- Fase 2 · Lote 4: búzios.

create table public.clientes (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  tel            text,
  nasc           date,
  orixa          text,                    -- orixá que respondeu no jogo
  como_conheceu  text,
  indicado_por   uuid references public.filhos (id) on delete set null,
  obs            text,
  criado_em      timestamptz not null default now()
);

create index clientes_nome_idx on public.clientes (lower(nome));

-- Um jogo é de um cliente OU de um filho de santo.
create table public.jogos (
  id          uuid primary key default gen_random_uuid(),
  cliente_id  uuid references public.clientes (id) on delete cascade,
  filho_id    uuid references public.filhos (id) on delete cascade,
  data        date,                       -- vazio quando está na fila de espera
  hora        time,
  valor       numeric(10, 2) not null default 0,
  situacao    text not null default 'Marcado'
              check (situacao in ('Marcado', 'Realizado', 'Faltou', 'Cancelado', 'Na fila')),
  pago        boolean not null default false,
  forma       text,                       -- Pix, Dinheiro, Cartão, Outro
  nasc        date,                       -- data usada na somatória
  mapa        jsonb not null default '{}', -- casas da cruz e da grade
  disse       text,                       -- o que o jogo disse
  ebo         text,                       -- ebó, banho ou trabalho indicado
  ebo_valor   numeric(10, 2),
  retorno     date,
  obs         text,
  criado_em   timestamptz not null default now(),
  check ((cliente_id is null) <> (filho_id is null))
);

create index jogos_data_idx on public.jogos (data);

-- Jogo pago entra no caixa da casa, se o painel mandar (Búzios → entra no caixa).
create or replace function public.jogo_lancar()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_caixa boolean;
  v_nome text;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.lancamentos where origem = 'jogo' and origem_id = old.id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') and new.pago and new.valor > 0 then
    select coalesce((c.parametros -> 'buzios' ->> 'entra_no_caixa')::boolean, true) into v_caixa from public.config c;
    if v_caixa then
      select coalesce(
        (select nome from public.clientes where id = new.cliente_id),
        (select nome from public.filhos where id = new.filho_id)
      ) into v_nome;
      insert into public.lancamentos (tipo, categoria, descricao, valor, data, origem, origem_id, filho_id)
      values ('entrada', 'Búzios', 'Jogo de búzios — ' || coalesce(v_nome, ''), new.valor,
              coalesce(new.data, current_date), 'jogo', new.id, new.filho_id);
    end if;
  end if;
  return null;
end
$$;

create trigger jogo_lancar
  after insert or update or delete on public.jogos
  for each row execute function public.jogo_lancar();

alter table public.clientes enable row level security;
alter table public.jogos    enable row level security;

create policy "equipe gerencia clientes" on public.clientes
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia jogos" on public.jogos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
