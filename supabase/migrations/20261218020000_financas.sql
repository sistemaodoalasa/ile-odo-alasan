-- Fase 1 · Lote 2: finanças.
-- O caixa é uma tabela só (lancamentos). Mensalidades e compras pagas por filhos
-- gravam seus lançamentos por gatilho, para o saldo nunca ficar fora de sincronia.

-- Mensalidades: guarda só o que aconteceu. "Pendente" é a falta de linha.
create table public.mensalidades (
  id         uuid primary key default gen_random_uuid(),
  filho_id   uuid not null references public.filhos (id) on delete cascade,
  mes        text not null check (mes ~ '^\d{4}-\d{2}$'),
  situacao   text not null check (situacao in ('pago', 'nao_devido')),
  valor      numeric(10, 2),
  data       date,
  motivo     text,
  criado_em  timestamptz not null default now(),
  unique (filho_id, mes)
);

-- Toda entrada e saída de dinheiro.
create table public.lancamentos (
  id           uuid primary key default gen_random_uuid(),
  tipo         text not null check (tipo in ('entrada', 'saida')),
  categoria    text not null,
  descricao    text not null,
  valor        numeric(10, 2) not null check (valor >= 0),
  data         date not null,
  origem       text not null default 'avulso',  -- mensalidade, doacao, gasto, conta_fixa, compra_filho, avulso
  origem_id    uuid,                             -- registro que gerou o lançamento
  competencia  text,                             -- mês de referência (contas fixas, mensalidades)
  grupo        uuid,                             -- parcelas de um mesmo gasto
  filho_id     uuid references public.filhos (id) on delete set null,
  criado_em    timestamptz not null default now()
);

create index lancamentos_data_idx on public.lancamentos (data);
create index lancamentos_origem_idx on public.lancamentos (origem, origem_id);

-- Contas fixas: uma regra por conta. O pagamento de cada mês vira um lançamento.
create table public.contas_fixas (
  id         uuid primary key default gen_random_uuid(),
  descricao  text not null,
  categoria  text not null,
  valor      numeric(10, 2) not null check (valor >= 0),
  dia        int not null default 10 check (dia between 1 and 31),
  inicio     text not null check (inicio ~ '^\d{4}-\d{2}$'),
  fim        text check (fim ~ '^\d{4}-\d{2}$'),
  criado_em  timestamptz not null default now()
);

-- Compra paga por um ou mais filhos.
-- forma 1: não mexe no caixa. forma 2: cada parte entra como doação e sai como gasto.
create table public.compras_filhos (
  id         uuid primary key default gen_random_uuid(),
  descricao  text not null,
  categoria  text not null,
  data       date not null,
  forma      smallint not null check (forma in (1, 2)),
  criado_em  timestamptz not null default now()
);

create table public.compras_filhos_partes (
  compra_id  uuid not null references public.compras_filhos (id) on delete cascade,
  filho_id   uuid not null references public.filhos (id) on delete cascade,
  valor      numeric(10, 2) not null check (valor >= 0),
  primary key (compra_id, filho_id)
);

-- Gatilho: mensalidade paga gera lançamento; o que passar do mínimo vira doação.
create or replace function public.mensalidade_lancar()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_minimo numeric;
  v_excedente boolean;
  v_nome text;
  v_base numeric;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.lancamentos where origem = 'mensalidade' and origem_id = old.id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') and new.situacao = 'pago' and coalesce(new.valor, 0) > 0 then
    select (c.parametros -> 'financas' ->> 'mensalidade_minima')::numeric,
           coalesce((c.parametros -> 'financas' ->> 'excedente_vira_doacao')::boolean, true)
      into v_minimo, v_excedente
      from public.config c;
    select f.nome into v_nome from public.filhos f where f.id = new.filho_id;

    v_base := case when v_excedente and new.valor > v_minimo then v_minimo else new.valor end;

    insert into public.lancamentos (tipo, categoria, descricao, valor, data, origem, origem_id, competencia, filho_id)
    values ('entrada', 'Mensalidade', 'Mensalidade de ' || v_nome || ' (' || new.mes || ')',
            v_base, coalesce(new.data, current_date), 'mensalidade', new.id, new.mes, new.filho_id);

    if new.valor > v_base then
      insert into public.lancamentos (tipo, categoria, descricao, valor, data, origem, origem_id, competencia, filho_id)
      values ('entrada', 'Doação', 'Doação de ' || v_nome || ' junto com a mensalidade (' || new.mes || ')',
              new.valor - v_base, coalesce(new.data, current_date), 'mensalidade', new.id, new.mes, new.filho_id);
    end if;
  end if;
  return null;
end
$$;

create trigger mensalidade_lancar
  after insert or update or delete on public.mensalidades
  for each row execute function public.mensalidade_lancar();

-- Gatilho: parte de compra paga por filho, na forma 2, vira doação + gasto.
create or replace function public.compra_parte_lancar()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_compra public.compras_filhos%rowtype;
  v_nome text;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    delete from public.lancamentos
     where origem = 'compra_filho' and origem_id = old.compra_id and filho_id = old.filho_id;
  end if;

  if tg_op in ('INSERT', 'UPDATE') then
    select * into v_compra from public.compras_filhos where id = new.compra_id;
    if v_compra.forma = 2 and new.valor > 0 then
      select f.nome into v_nome from public.filhos f where f.id = new.filho_id;
      insert into public.lancamentos (tipo, categoria, descricao, valor, data, origem, origem_id, filho_id)
      values ('entrada', 'Doação', 'Doação de ' || v_nome || ': ' || v_compra.descricao,
              new.valor, v_compra.data, 'compra_filho', v_compra.id, new.filho_id);
      insert into public.lancamentos (tipo, categoria, descricao, valor, data, origem, origem_id, filho_id)
      values ('saida', v_compra.categoria, v_compra.descricao || ' (pago por ' || v_nome || ')',
              new.valor, v_compra.data, 'compra_filho', v_compra.id, new.filho_id);
    end if;
  end if;
  return null;
end
$$;

create trigger compra_parte_lancar
  after insert or update or delete on public.compras_filhos_partes
  for each row execute function public.compra_parte_lancar();

-- RLS: só a equipe (Iyá e administradores) mexe em finanças.
alter table public.mensalidades          enable row level security;
alter table public.lancamentos           enable row level security;
alter table public.contas_fixas          enable row level security;
alter table public.compras_filhos        enable row level security;
alter table public.compras_filhos_partes enable row level security;

create policy "equipe gerencia mensalidades" on public.mensalidades
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia lancamentos" on public.lancamentos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia contas fixas" on public.contas_fixas
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia compras" on public.compras_filhos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia partes" on public.compras_filhos_partes
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());

-- Novo parâmetro: a partir de quando a casa cobra mensalidade pelo sistema.
-- Meses anteriores não contam como atraso. Ajustável em Configurações.
update public.config
   set parametros = jsonb_set(parametros, '{financas,inicio_mensalidades}', to_jsonb(to_char(current_date, 'YYYY-MM')));
