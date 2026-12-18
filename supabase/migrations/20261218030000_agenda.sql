-- Fase 1 · Lote 3: agenda da casa.
-- Aniversários, anos de santo e vencimentos são calculados; aqui ficam só os compromissos.

create table public.eventos (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null,
  tipo       text not null default 'Xirê / Festa',
  data       date not null,
  hora       time,
  obs        text,
  criado_em  timestamptz not null default now()
);

create index eventos_data_idx on public.eventos (data);

alter table public.eventos enable row level security;

create policy "equipe gerencia eventos" on public.eventos
  for all to authenticated using (public.eh_equipe()) with check (public.eh_equipe());
