-- Apaga TODOS os dados de exemplo (ids que começam com 00000000-0000-4000-8000-).
-- Os dados cadastrados de verdade não são afetados.

-- Agenda
delete from public.eventos where id::text like '00000000-0000-4000-8000-%';

-- Finanças
delete from public.compras_filhos where id::text like '00000000-0000-4000-8000-%';
delete from public.lancamentos
 where id::text like '00000000-0000-4000-8000-%'
    or origem_id::text like '00000000-0000-4000-8000-%'
    or grupo::text like '00000000-0000-4000-8000-%';
delete from public.contas_fixas where id::text like '00000000-0000-4000-8000-%';
delete from public.mensalidades where id::text like '00000000-0000-4000-8000-%';

-- Filhos (registros, obrigações e ewós saem junto)
delete from public.filhos where id::text like '00000000-0000-4000-8000-%';
