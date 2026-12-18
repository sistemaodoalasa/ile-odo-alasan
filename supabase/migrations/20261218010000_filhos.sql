-- Fase 1 · Lote 1: filhos da casa, ewós privados, registros e obrigações.

create table public.filhos (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null,
  nasc                date,
  tel                 text,
  endereco            text,
  contato_emergencia  text,
  cargo               text,
  orunko              text,          -- nome de santo
  orixa               text,
  qualidade           text,
  junto               text,
  odu                 text,
  odu_feitura         text,
  feitura             date,          -- data da iniciação
  iniciador           text,
  ojubona             text,
  barco               text,
  posicao_barco       text,
  entrada             date,          -- entrada nesta casa
  casa_origem         text,
  trouxe_ibas         boolean not null default false,
  ibas                text[] not null default '{}',
  ibas_obs            text,
  saida               date,          -- saída da casa (se saiu)
  obs                 text,
  extras              jsonb not null default '{}',   -- campos extras definidos no painel
  criado_em           timestamptz not null default now()
);

create index filhos_nome_idx on public.filhos (lower(nome));

-- Ewós e quizilas: tabela separada para que só a Iyá leia.
create table public.filhos_privado (
  filho_id  uuid primary key references public.filhos (id) on delete cascade,
  ewos      text not null default ''
);

-- Histórico: deká, cargo recebido, obrigação, bori, ebó...
create table public.registros (
  id        uuid primary key default gen_random_uuid(),
  filho_id  uuid not null references public.filhos (id) on delete cascade,
  tipo      text not null,
  data      date not null,
  detalhes  text
);

create index registros_filho_idx on public.registros (filho_id, data desc);

-- Obrigações de 1, 3, 7, 14 e 21 anos já pagas. As previstas são calculadas a partir da feitura.
create table public.obrigacoes_pagas (
  filho_id        uuid not null references public.filhos (id) on delete cascade,
  anos            int  not null check (anos in (1, 3, 7, 14, 21)),
  data_pagamento  date not null,
  primary key (filho_id, anos)
);

-- Liga o perfil de login ao cadastro do filho.
alter table public.perfis
  add constraint perfis_filho_fk foreign key (filho_id) references public.filhos (id) on delete set null;

-- RLS ---------------------------------------------------------------------
alter table public.filhos           enable row level security;
alter table public.filhos_privado   enable row level security;
alter table public.registros        enable row level security;
alter table public.obrigacoes_pagas enable row level security;

create policy "equipe gerencia filhos" on public.filhos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());

create policy "so a iya ve ewos" on public.filhos_privado
  for all to authenticated using (public.eh_iya()) with check (public.eh_iya());

create policy "equipe gerencia registros" on public.registros
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());

create policy "equipe gerencia obrigacoes" on public.obrigacoes_pagas
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
