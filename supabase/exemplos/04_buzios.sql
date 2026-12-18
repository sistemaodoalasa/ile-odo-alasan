-- Clientes e jogos de EXEMPLO. Rode no SQL Editor depois do 01_filhos.sql.
-- Jogos pagos entram no caixa sozinhos (se o painel mandar).

insert into public.clientes (id, nome, tel, nasc, orixa, como_conheceu, indicado_por, obs) values
  ('00000000-0000-4000-8000-000000000901', 'Roberto Mendes (exemplo)', '48 97777-0001', '1975-03-14', 'Ogum', 'Indicação de Ana Paula', '00000000-0000-4000-8000-000000000101', null),
  ('00000000-0000-4000-8000-000000000902', 'Patrícia Lopes (exemplo)', '48 97777-0002', '1990-09-02', 'Oxum', 'Instagram', null, null),
  ('00000000-0000-4000-8000-000000000903', 'Sandra Oliveira (exemplo)', '48 97777-0003', '1968-12-30', null, 'Passou na rua', null, 'Prefere jogo à tarde.'),
  ('00000000-0000-4000-8000-000000000904', 'Thiago Rocha (exemplo)', '48 97777-0004', '2000-06-11', null, 'Indicação de Carlos', '00000000-0000-4000-8000-000000000102', null);

insert into public.jogos (id, cliente_id, filho_id, data, hora, valor, situacao, pago, forma, nasc, mapa, disse, ebo, ebo_valor, retorno) values
  ('00000000-0000-4000-8000-000000001001', '00000000-0000-4000-8000-000000000901', null, '2026-11-20', '14:00', 350, 'Realizado', true, 'Pix', '1975-03-14',
   '{"t":"7","l":"3","r":"12","b":"5","g":["2","9","4","11","6","1","8","10"]}',
   'Exemplo: caminho aberto no trabalho; cuidar da saúde e evitar discussões em casa.', 'Ebó de limpeza e banho de folhas', 180, '2027-01-15'),
  ('00000000-0000-4000-8000-000000001002', '00000000-0000-4000-8000-000000000902', null, '2026-12-12', '10:30', 350, 'Realizado', false, null, '1990-09-02',
   '{"t":"4","l":"8","r":"6","b":"10","g":["3","5","","","","","",""]}', 'Exemplo: pediu orientação sobre mudança de cidade.', null, null, null),
  ('00000000-0000-4000-8000-000000001003', '00000000-0000-4000-8000-000000000903', null, '2026-12-22', '15:00', 350, 'Marcado', false, null, '1968-12-30', '{}', null, null, null, null),
  ('00000000-0000-4000-8000-000000001004', '00000000-0000-4000-8000-000000000904', null, null, null, 350, 'Na fila', false, null, '2000-06-11', '{}', null, null, null, null),
  ('00000000-0000-4000-8000-000000001005', null, '00000000-0000-4000-8000-000000000103', '2026-10-05', '09:00', 0, 'Realizado', false, null, '1996-01-05',
   '{"t":"9","l":"2","r":"14","b":"6","g":["","","","","","","",""]}', 'Exemplo: jogo de rotina antes do bori.', 'Bori', null, null);
