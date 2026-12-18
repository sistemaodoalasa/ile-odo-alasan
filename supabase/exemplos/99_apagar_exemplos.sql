-- Apaga TODOS os dados de exemplo (ids que começam com 00000000-0000-4000-8000-).
-- Os dados cadastrados de verdade não são afetados.
-- Registros, obrigações e ewós dos filhos de exemplo saem junto (on delete cascade).
-- Novos módulos acrescentam linhas aqui.

delete from public.filhos where id::text like '00000000-0000-4000-8000-%';
