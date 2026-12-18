-- Dados de EXEMPLO de finanças. Rode no SQL Editor depois do 01_filhos.sql.
-- Ids começam com 00000000-0000-4000-8000-. Para apagar: 99_apagar_exemplos.sql

-- Saldo trazido do caderno antigo, para o caixa não começar negativo
insert into public.lancamentos (id, tipo, categoria, descricao, valor, data, origem) values
  ('00000000-0000-4000-8000-000000000201', 'entrada', 'Outra entrada', 'Saldo do caixa anterior (exemplo)', 3000, '2026-10-31', 'avulso');

-- Mensalidades (os lançamentos saem sozinhos pelo gatilho)
insert into public.mensalidades (id, filho_id, mes, situacao, valor, data, motivo) values
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000101', '2026-11', 'pago', 150, '2026-11-05', null),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000102', '2026-11', 'pago', 150, '2026-11-08', null),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000103', '2026-11', 'pago', 150, '2026-11-10', null),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000105', '2026-11', 'pago', 150, '2026-11-12', null),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000104', '2026-11', 'nao_devido', null, null, 'Primeiro mês na casa'),
  ('00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000101', '2026-12', 'pago', 160, '2026-12-04', null),
  ('00000000-0000-4000-8000-000000000307', '00000000-0000-4000-8000-000000000102', '2026-12', 'pago', 150, '2026-12-07', null),
  ('00000000-0000-4000-8000-000000000308', '00000000-0000-4000-8000-000000000105', '2026-12', 'pago', 150, '2026-12-10', null);

-- Contas fixas
insert into public.contas_fixas (id, descricao, categoria, valor, dia, inicio, fim) values
  ('00000000-0000-4000-8000-000000000401', 'Aluguel (exemplo)', 'Aluguel', 1200, 5, '2026-01', null),
  ('00000000-0000-4000-8000-000000000402', 'Luz (exemplo)', 'Luz, água e gás', 180, 10, '2026-01', null),
  ('00000000-0000-4000-8000-000000000403', 'Água (exemplo)', 'Luz, água e gás', 90, 15, '2026-01', null),
  ('00000000-0000-4000-8000-000000000404', 'Internet (exemplo)', 'Outros', 100, 20, '2026-01', null);

-- Pagamentos das contas fixas: novembro inteiro, dezembro só aluguel e luz
insert into public.lancamentos (id, tipo, categoria, descricao, valor, data, origem, origem_id, competencia) values
  ('00000000-0000-4000-8000-000000000501', 'saida', 'Aluguel', 'Aluguel (exemplo) (Novembro de 2026)', 1200, '2026-11-05', 'conta_fixa', '00000000-0000-4000-8000-000000000401', '2026-11'),
  ('00000000-0000-4000-8000-000000000502', 'saida', 'Luz, água e gás', 'Luz (exemplo) (Novembro de 2026)', 176.40, '2026-11-10', 'conta_fixa', '00000000-0000-4000-8000-000000000402', '2026-11'),
  ('00000000-0000-4000-8000-000000000503', 'saida', 'Luz, água e gás', 'Água (exemplo) (Novembro de 2026)', 88.20, '2026-11-15', 'conta_fixa', '00000000-0000-4000-8000-000000000403', '2026-11'),
  ('00000000-0000-4000-8000-000000000504', 'saida', 'Outros', 'Internet (exemplo) (Novembro de 2026)', 100, '2026-11-20', 'conta_fixa', '00000000-0000-4000-8000-000000000404', '2026-11'),
  ('00000000-0000-4000-8000-000000000505', 'saida', 'Aluguel', 'Aluguel (exemplo) (Dezembro de 2026)', 1200, '2026-12-05', 'conta_fixa', '00000000-0000-4000-8000-000000000401', '2026-12'),
  ('00000000-0000-4000-8000-000000000506', 'saida', 'Luz, água e gás', 'Luz (exemplo) (Dezembro de 2026)', 192.15, '2026-12-10', 'conta_fixa', '00000000-0000-4000-8000-000000000402', '2026-12');

-- Gastos avulsos, um parcelado em 3x, e uma doação de visitante
insert into public.lancamentos (id, tipo, categoria, descricao, valor, data, origem, grupo, filho_id) values
  ('00000000-0000-4000-8000-000000000601', 'saida', 'Velas e ervas', 'Velas de 7 dias (exemplo)', 85, '2026-12-03', 'gasto', null, null),
  ('00000000-0000-4000-8000-000000000602', 'saida', 'Manutenção da casa', 'Atabaques novos (exemplo) (1/3)', 300, '2026-12-08', 'gasto', '00000000-0000-4000-8000-000000000699', null),
  ('00000000-0000-4000-8000-000000000603', 'saida', 'Manutenção da casa', 'Atabaques novos (exemplo) (2/3)', 300, '2027-01-08', 'gasto', '00000000-0000-4000-8000-000000000699', null),
  ('00000000-0000-4000-8000-000000000604', 'saida', 'Manutenção da casa', 'Atabaques novos (exemplo) (3/3)', 300, '2027-02-08', 'gasto', '00000000-0000-4000-8000-000000000699', null),
  ('00000000-0000-4000-8000-000000000605', 'entrada', 'Doação', 'Visitante do xirê (exemplo)', 200, '2026-12-06', 'doacao', null, null);

-- Compra paga por dois filhos, registrada como doação + gasto (forma 2)
insert into public.compras_filhos (id, descricao, categoria, data, forma) values
  ('00000000-0000-4000-8000-000000000701', 'Flores para o xirê (exemplo)', 'Material de função', '2026-12-10', 2);
insert into public.compras_filhos_partes (compra_id, filho_id, valor) values
  ('00000000-0000-4000-8000-000000000701', '00000000-0000-4000-8000-000000000101', 40),
  ('00000000-0000-4000-8000-000000000701', '00000000-0000-4000-8000-000000000102', 60);
