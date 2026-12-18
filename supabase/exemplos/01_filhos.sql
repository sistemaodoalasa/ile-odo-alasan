-- Dados de EXEMPLO para demonstração. Rode no SQL Editor do Supabase.
-- Todos os ids começam com 00000000-0000-4000-8000- e os nomes terminam com "(exemplo)".
-- Para apagar tudo: supabase/exemplos/99_apagar_exemplos.sql

insert into public.filhos (id, nome, nasc, tel, cargo, orunko, orixa, qualidade, junto, odu, feitura, iniciador, ojubona, barco, posicao_barco, entrada, trouxe_ibas, ibas, obs) values
  ('00000000-0000-4000-8000-000000000101', 'Ana Paula Ferreira (exemplo)', '1988-04-12', '48 99999-0001', 'Ebomi', 'Omi Lewá', 'Oxum', 'Ipondá', 'Ogum', '5 — Oxé', '2012-06-20', 'Iyá da casa', 'Pai Roberto', 'Barco de 2012, com 3 iaôs', 'Dofona', '2011-11-10', false, '{Oxum,Ori}', 'Ajuda na cozinha de santo.'),
  ('00000000-0000-4000-8000-000000000102', 'Carlos Eduardo Lima (exemplo)', '1979-12-28', '48 99999-0002', 'Ogã', null, 'Xangô', 'Airá', 'Iansã / Oyá', '12 — Ejilaxeborá', '2019-09-07', 'Iyá da casa', null, null, null, '2018-05-01', false, '{Xangô}', null),
  ('00000000-0000-4000-8000-000000000103', 'Juliana Ramos (exemplo)', '1996-01-05', '48 99999-0003', 'Iaô', 'Oyá Tolá', 'Iansã / Oyá', 'Igbalé', 'Xangô', '9 — Ossá', '2025-03-15', 'Iyá da casa', 'Ana Paula', 'Barco de 2025', 'Dofonitinha', '2024-02-10', false, '{Iansã / Oyá,Ori}', null),
  ('00000000-0000-4000-8000-000000000104', 'Marcos Vinícius Souza (exemplo)', '2001-08-19', '48 99999-0004', 'Abiã', null, 'Oxóssi', null, null, null, null, null, null, null, null, '2026-03-01', false, '{}', 'Frequenta desde março.'),
  ('00000000-0000-4000-8000-000000000105', 'Beatriz Nascimento (exemplo)', '1983-12-20', '48 99999-0005', 'Ekedi', null, 'Iemanjá', 'Ogunté', 'Oxalufã', '10 — Ofun', '2016-11-02', 'Iyá da casa', null, null, null, '2016-01-15', true, '{Iemanjá}', 'Trouxe o assentamento da casa anterior.');

insert into public.obrigacoes_pagas (filho_id, anos, data_pagamento) values
  ('00000000-0000-4000-8000-000000000101', 1, '2013-06-22'),
  ('00000000-0000-4000-8000-000000000101', 3, '2015-06-20'),
  ('00000000-0000-4000-8000-000000000101', 7, '2019-06-21'),
  ('00000000-0000-4000-8000-000000000102', 1, '2020-09-10'),
  ('00000000-0000-4000-8000-000000000102', 3, '2022-09-08'),
  ('00000000-0000-4000-8000-000000000102', 7, '2026-09-07'),
  ('00000000-0000-4000-8000-000000000103', 1, '2026-03-16'),
  ('00000000-0000-4000-8000-000000000105', 1, '2017-11-05'),
  ('00000000-0000-4000-8000-000000000105', 3, '2019-11-02');

insert into public.registros (filho_id, tipo, data, detalhes) values
  ('00000000-0000-4000-8000-000000000101', 'Deká', '2019-06-21', 'Recebeu o deká na obrigação de 7 anos.'),
  ('00000000-0000-4000-8000-000000000101', 'Cargo recebido', '2020-01-15', 'Iyabassê da casa.'),
  ('00000000-0000-4000-8000-000000000103', 'Bori', '2024-11-30', null),
  ('00000000-0000-4000-8000-000000000104', 'Ebó', '2026-04-12', 'Ebó de limpeza indicado no jogo.');

insert into public.filhos_privado (filho_id, ewos) values
  ('00000000-0000-4000-8000-000000000101', 'Exemplo: não come abóbora; evitar roupa preta.');
