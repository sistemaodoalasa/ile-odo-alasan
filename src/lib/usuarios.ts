import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase, type Perfil } from './supabase'
import type { Permissoes } from './permissoes'

export function useUsuarios() {
  return useQuery({
    queryKey: ['usuarios'],
    queryFn: async () => {
      const { data, error } = await supabase.from('perfis').select('id, email, nome, papel, filho_id, permissoes').order('nome')
      if (error) throw error
      return data as Perfil[]
    },
  })
}

function useRpc<T>(fn: (x: T) => Promise<void>, aviso: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { aviso },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['usuarios'] }),
  })
}

const rpc = async (nome: string, args: Record<string, unknown>) => {
  const { error } = await supabase.rpc(nome, args)
  if (error) throw error
}

export const useCriarUsuario = () =>
  useRpc(
    (x: { email: string; senha: string; nome: string; permissoes: Permissoes }) =>
      rpc('criar_usuario', { p_email: x.email, p_senha: x.senha, p_nome: x.nome, p_permissoes: x.permissoes }),
    'Usuário criado',
  )

export const useSalvarUsuario = () =>
  useRpc((x: { id: string; nome: string; permissoes: Permissoes }) => rpc('salvar_usuario', { p_id: x.id, p_nome: x.nome, p_permissoes: x.permissoes }), 'Usuário salvo')

export const useDefinirSenha = () => useRpc((x: { id: string; senha: string }) => rpc('definir_senha', { p_id: x.id, p_senha: x.senha }), 'Senha trocada')

export const useExcluirUsuario = () => useRpc((id: string) => rpc('excluir_usuario', { p_id: id }), 'Acesso removido')
