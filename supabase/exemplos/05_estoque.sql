-- Dados de EXEMPLO do estoque. Rode no SQL Editor do Supabase depois de 01 a 04.
-- Os itens terminam com "(exemplo)". Para apagar: 99_apagar_exemplos.sql

insert into public.itens (id, nome, categoria, unidade, qtd, minimo, valor, almox_id, local) values
  ('00000000-0000-4000-8000-000000000501', 'Vela branca de 7 dias (exemplo)', 'Velas', 'un', 0, 10, 12.90, (select id from public.almoxarifados where nome = 'Loja do Cezinha'), 'Prateleira de cima'),
  ('00000000-0000-4000-8000-000000000502', 'Vela palito branca (exemplo)', 'Velas', 'maço', 0, 5, 8.50, (select id from public.almoxarifados where nome = 'Loja do Cezinha'), 'Caixa azul'),
  ('00000000-0000-4000-8000-000000000503', 'Canjica branca (exemplo)', 'Grãos e farinhas', 'kg', 0, 3, 9.80, (select id from public.almoxarifados where nome = 'Cozinha'), 'Armário 2'),
  ('00000000-0000-4000-8000-000000000504', 'Feijão fradinho (exemplo)', 'Grãos e farinhas', 'kg', 0, 3, 11.50, (select id from public.almoxarifados where nome = 'Cozinha'), 'Armário 2'),
  ('00000000-0000-4000-8000-000000000505', 'Azeite de dendê (exemplo)', 'Bebidas', 'l', 0, 2, 24.00, (select id from public.almoxarifados where nome = 'Cozinha'), null),
  ('00000000-0000-4000-8000-000000000506', 'Mel (exemplo)', 'Outros', 'un', 0, 2, 18.00, (select id from public.almoxarifados where nome = 'Quarto de Osun e Iyemonjá'), null),
  ('00000000-0000-4000-8000-000000000507', 'Quartinha de barro (exemplo)', 'Louças e quartinhas', 'un', 0, 4, 22.00, (select id from public.almoxarifados where nome = 'Quarto Grande'), 'Estante do fundo'),
  ('00000000-0000-4000-8000-000000000508', 'Morim branco (exemplo)', 'Tecidos e roupas', 'm', 0, 10, 7.90, (select id from public.almoxarifados where nome = 'Quarto de Oxalá'), 'Baú'),
  ('00000000-0000-4000-8000-000000000509', 'Fio de miçanga amarela (exemplo)', 'Fios e contas', 'pct', 0, null, 6.50, (select id from public.almoxarifados where nome = 'Ateliê'), null),
  ('00000000-0000-4000-8000-000000000510', 'Defumador de alecrim (exemplo)', 'Defumação', 'un', 0, 6, 4.00, (select id from public.almoxarifados where nome = 'Loja do Cezinha'), null);

-- As quantidades entram como movimentos (o gatilho atualiza o saldo de cada item).
insert into public.movimentos (id, item_id, tipo, qtd, data, motivo, valor_unit) values
  ('00000000-0000-4000-8000-000000000551', '00000000-0000-4000-8000-000000000501', 'entrada', 24, current_date - 40, 'Compra no atacado', 12.90),
  ('00000000-0000-4000-8000-000000000552', '00000000-0000-4000-8000-000000000501', 'saida', 16, current_date - 10, 'Função — obrigação de Oxum', 12.90),
  ('00000000-0000-4000-8000-000000000553', '00000000-0000-4000-8000-000000000502', 'entrada', 12, current_date - 40, 'Compra', 8.50),
  ('00000000-0000-4000-8000-000000000554', '00000000-0000-4000-8000-000000000503', 'entrada', 5, current_date - 30, 'Compra', 9.80),
  ('00000000-0000-4000-8000-000000000555', '00000000-0000-4000-8000-000000000503', 'saida', 3, current_date - 5, 'Comida de santo', 9.80),
  ('00000000-0000-4000-8000-000000000556', '00000000-0000-4000-8000-000000000504', 'entrada', 6, current_date - 30, 'Doação de Ana Paula', 11.50),
  ('00000000-0000-4000-8000-000000000557', '00000000-0000-4000-8000-000000000505', 'entrada', 1, current_date - 20, 'Compra', 24.00),
  ('00000000-0000-4000-8000-000000000558', '00000000-0000-4000-8000-000000000506', 'entrada', 4, current_date - 15, 'Compra', 18.00),
  ('00000000-0000-4000-8000-000000000559', '00000000-0000-4000-8000-000000000507', 'entrada', 9, current_date - 60, 'Compra', 22.00),
  ('00000000-0000-4000-8000-000000000560', '00000000-0000-4000-8000-000000000508', 'entrada', 25, current_date - 60, 'Compra', 7.90),
  ('00000000-0000-4000-8000-000000000561', '00000000-0000-4000-8000-000000000509', 'entrada', 8, current_date - 25, 'Compra', 6.50),
  ('00000000-0000-4000-8000-000000000562', '00000000-0000-4000-8000-000000000510', 'entrada', 4, current_date - 12, 'Compra', 4.00);
