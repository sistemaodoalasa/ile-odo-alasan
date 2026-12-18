-- Compromissos de EXEMPLO. Rode no SQL Editor depois do 01_filhos.sql.
-- Aniversários e anos de santo aparecem sozinhos a partir das fichas dos filhos.

insert into public.eventos (id, titulo, tipo, data, hora, obs) values
  ('00000000-0000-4000-8000-000000000801', 'Xirê de Oxum (exemplo)', 'Xirê / Festa', '2026-12-20', '19:00', 'Chegar às 16h para arrumar o barracão.'),
  ('00000000-0000-4000-8000-000000000802', 'Reunião de filhos (exemplo)', 'Reunião', '2026-12-27', '15:00', 'Pauta: festas de 2027 e prestação de contas.'),
  ('00000000-0000-4000-8000-000000000803', 'Ebó de início de ano (exemplo)', 'Função / Obrigação', '2027-01-06', '08:00', null),
  ('00000000-0000-4000-8000-000000000804', 'Festa de Oxóssi (exemplo)', 'Xirê / Festa', '2027-01-20', '20:00', null);
