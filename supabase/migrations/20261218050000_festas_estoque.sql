-- Lote 5: festas e estoque.

-- ======================= FESTAS =======================
create table public.festas (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,
  tipo               text not null,
  data               date not null,
  hora               time,
  orixa              text,
  filho_id           uuid references public.filhos (id) on delete set null,  -- filho do ajodún
  responsaveis       text,
  cota               numeric(10, 2) not null default 0,  -- contribuição de cada filho
  contribuicao_dono  numeric(10, 2) not null default 0,  -- valor combinado com o filho do ajodún
  obs                text,
  tarefas            jsonb not null default '[]',  -- [{id, t, ok, prazo, resp}]
  custos             jsonb not null default '[]',  -- [{id, d, v, pg, lanc}]
  materiais          jsonb not null default '[]',  -- [{id, t, q, un, quem, ok, est}]
  criado_em          timestamptz not null default now()
);

create index festas_data_idx on public.festas (data);

-- Uma linha por filho que deve contribuir. Os pagamentos ficam em lancamentos (origem 'festa').
create table public.contribuicoes (
  festa_id  uuid not null references public.festas (id) on delete cascade,
  filho_id  uuid not null references public.filhos (id) on delete cascade,
  devido    numeric(10, 2) not null default 0,
  dono      boolean not null default false,  -- é o filho do ajodún
  primary key (festa_id, filho_id)
);

-- Ao excluir a festa, saem do caixa as contribuições e os custos pagos dela.
create or replace function public.festa_limpar_caixa()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from public.lancamentos where origem in ('festa', 'festa_custo') and origem_id = old.id;
  return old;
end
$$;

create trigger festa_limpar_caixa
  before delete on public.festas
  for each row execute function public.festa_limpar_caixa();

-- ======================= ESTOQUE =======================
create table public.almoxarifados (
  id     uuid primary key default gen_random_uuid(),
  nome   text not null unique,
  ordem  int not null default 0
);

create table public.itens (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  categoria  text,
  unidade    text not null default 'un',
  qtd        numeric(12, 3) not null default 0,
  minimo     numeric(12, 3),
  valor      numeric(10, 2),          -- valor de cada unidade
  almox_id   uuid references public.almoxarifados (id) on delete set null,
  local      text,                    -- lugar dentro do almoxarifado
  obs        text,
  criado_em  timestamptz not null default now()
);

create index itens_nome_idx on public.itens (lower(nome));

create table public.movimentos (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.itens (id) on delete cascade,
  tipo        text not null check (tipo in ('entrada', 'saida', 'transferencia')),
  qtd         numeric(12, 3) not null default 0,
  data        date not null default current_date,
  motivo      text,
  valor_unit  numeric(10, 2),
  festa_id    uuid references public.festas (id) on delete set null,
  de_almox    text,
  para_almox  text,
  criado_em   timestamptz not null default now()
);

create index movimentos_item_idx on public.movimentos (item_id, data desc);

-- A quantidade do item acompanha as entradas e saídas.
create or replace function public.movimento_qtd()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.tipo = 'entrada' then update public.itens set qtd = qtd + new.qtd where id = new.item_id;
    elsif new.tipo = 'saida' then update public.itens set qtd = qtd - new.qtd where id = new.item_id;
    end if;
  elsif tg_op = 'DELETE' then
    if old.tipo = 'entrada' then update public.itens set qtd = qtd - old.qtd where id = old.item_id;
    elsif old.tipo = 'saida' then update public.itens set qtd = qtd + old.qtd where id = old.item_id;
    end if;
  end if;
  return null;
end
$$;

create trigger movimento_qtd
  after insert or delete on public.movimentos
  for each row execute function public.movimento_qtd();

-- Os almoxarifados da casa (resposta 6.12) e o do ateliê (decisão 7.3).
insert into public.almoxarifados (nome, ordem) values
  ('Loja do Cezinha', 1), ('Quarto dos Ojás', 2), ('Quarto de Oxalá', 3), ('Quarto de Oyá', 4),
  ('Quarto de Osun e Iyemonjá', 5), ('Quarto de Xangô e Obá', 6), ('Quarto de Oxosse', 7), ('Quarto de Ogun', 8),
  ('Quarto da Família Ijí', 9), ('Cozinha', 10), ('Quarto de Hóspedes', 11), ('Quarto Grande', 12),
  ('Almoxarifado Geral', 13), ('Ateliê', 14);

-- ======================= RLS =======================
alter table public.festas        enable row level security;
alter table public.contribuicoes enable row level security;
alter table public.almoxarifados enable row level security;
alter table public.itens         enable row level security;
alter table public.movimentos    enable row level security;

create policy "equipe gerencia festas" on public.festas
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia contribuicoes" on public.contribuicoes
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia almoxarifados" on public.almoxarifados
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia itens" on public.itens
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
create policy "equipe gerencia movimentos" on public.movimentos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
