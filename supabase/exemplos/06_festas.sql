-- Dados de EXEMPLO de festas. Rode no SQL Editor depois de 01 (filhos) e 05 (estoque).
-- Para apagar: 99_apagar_exemplos.sql

insert into public.festas (id, nome, tipo, data, hora, orixa, filho_id, responsaveis, cota, contribuicao_dono, obs, tarefas, custos, materiais) values
  ('00000000-0000-4000-8000-000000000601', 'Festa de Oxum (exemplo)', 'Xirê / Festejo', current_date + 25, '19:00', 'Oxum', null, 'Ana Paula e Beatriz', 30, 0,
   'Cardápio: omolocum, ipeté, canjica. Roupa: branco e amarelo.',
   jsonb_build_array(
     jsonb_build_object('id', gen_random_uuid(), 't', 'Definir cardápio', 'ok', true, 'prazo', current_date - 2, 'resp', 'Ana Paula Ferreira (exemplo)'),
     jsonb_build_object('id', gen_random_uuid(), 't', 'Comprar flores', 'ok', false, 'prazo', current_date - 1, 'resp', 'Beatriz Nascimento (exemplo)'),
     jsonb_build_object('id', gen_random_uuid(), 't', 'Lavar e passar as roupas', 'ok', false, 'prazo', current_date + 20, 'resp', null),
     jsonb_build_object('id', gen_random_uuid(), 't', 'Enviar convite', 'ok', false, 'prazo', current_date + 10, 'resp', null)
   ),
   jsonb_build_array(
     jsonb_build_object('id', gen_random_uuid(), 'd', 'Flores e enfeites', 'v', 180, 'pg', false, 'lanc', null),
     jsonb_build_object('id', gen_random_uuid(), 'd', 'Bebidas', 'v', 250, 'pg', false, 'lanc', null)
   ),
   jsonb_build_array(
     jsonb_build_object('id', gen_random_uuid(), 't', 'Mel (exemplo)', 'q', 3, 'un', 'un', 'quem', 'Carlos Eduardo Lima (exemplo)', 'ok', false, 'est', false),
     jsonb_build_object('id', gen_random_uuid(), 't', 'Canjica branca (exemplo)', 'q', 4, 'un', 'kg', 'quem', null, 'ok', false, 'est', false)
   )),
  ('00000000-0000-4000-8000-000000000602', 'Ajodún de 7 anos de Ana Paula (exemplo)', 'Ajodún', current_date + 60, '18:00', 'Oxum', '00000000-0000-4000-8000-000000000101', 'Iyá da casa', 0, 600,
   null,
   jsonb_build_array(
     jsonb_build_object('id', gen_random_uuid(), 't', 'Combinar a contribuição com a filha', 'ok', true, 'prazo', null, 'resp', null),
     jsonb_build_object('id', gen_random_uuid(), 't', 'Comprar os animais', 'ok', false, 'prazo', current_date + 50, 'resp', null)
   ),
   '[]'::jsonb, '[]'::jsonb);

-- Contribuições: cada filho ativo deve R$ 30 na festa de Oxum; Ana Paula combinou R$ 600 no ajodún.
insert into public.contribuicoes (festa_id, filho_id, devido, dono)
select '00000000-0000-4000-8000-000000000601', id, 30, false from public.filhos
 where id::text like '00000000-0000-4000-8000-%' and (saida is null or saida > current_date);
insert into public.contribuicoes (festa_id, filho_id, devido, dono) values
  ('00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000101', 600, true);

-- Pagamentos (entram no caixa).
insert into public.lancamentos (id, tipo, categoria, descricao, valor, data, origem, origem_id, filho_id) values
  ('00000000-0000-4000-8000-000000000651', 'entrada', 'Festas', 'Contribuição de Ana Paula Ferreira (exemplo) — Festa de Oxum (exemplo)', 30, current_date - 3, 'festa', '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000101'),
  ('00000000-0000-4000-8000-000000000652', 'entrada', 'Festas', 'Contribuição de Beatriz Nascimento (exemplo) — Festa de Oxum (exemplo)', 30, current_date - 2, 'festa', '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000105'),
  ('00000000-0000-4000-8000-000000000653', 'entrada', 'Festas', 'Contribuição de Dona Lúcia (vizinha) — Festa de Oxum (exemplo)', 50, current_date - 1, 'festa', '00000000-0000-4000-8000-000000000601', null),
  ('00000000-0000-4000-8000-000000000654', 'entrada', 'Festas', 'Contribuição de Ana Paula Ferreira (exemplo) — Ajodún de 7 anos de Ana Paula (exemplo)', 200, current_date - 7, 'festa', '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000101');
