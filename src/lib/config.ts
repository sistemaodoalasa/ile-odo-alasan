import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'

// Formato dos parâmetros do painel. Novos grupos entram aqui e no SQL inicial.
export type Parametros = {
  casa: { razao_social: string; cnpj: string; cidade: string; responsavel: string; cargo_responsavel: string }
  financas: {
    mensalidade_minima: number
    excedente_vira_doacao: boolean
    saldo_inicial: number
    meses_projecao: number
    inicio_mensalidades: string // AAAA-MM: antes disso não conta como atraso
    categorias_gasto: string[]
  }
  buzios: {
    valor_consulta: number
    entra_no_caixa: boolean
    desconto_indicacao: { ativo: boolean; tipo: 'valor' | 'percentual'; valor: number; vale_em: string[] }
  }
  festas: { tipos: string[]; tarefas_por_tipo: Record<string, { tarefa: string; prazo_dias: number | null }[]> }
  estoque: { motivos_saida: string[]; categorias: string[]; unidades: string[] }
  filhos: { cargos: string[]; tipos_registro: string[]; campos_extras: { nome: string; tipo: string }[] }
  mural: { comunicados: boolean; agenda: boolean; aniversarios: boolean; manual: boolean; membro_ve_mensalidades: boolean }
  atelie: { campos_opcionais: string[]; entra_no_caixa: boolean; situacoes: string[] }
}

export function useParametros() {
  return useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('config').select('parametros').single()
      if (error) throw error
      return data.parametros as Parametros
    },
  })
}

export function useSalvarParametros() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (parametros: Parametros) => {
      const { error } = await supabase.from('config').update({ parametros }).eq('id', true)
      if (error) throw error
    },
    meta: { aviso: 'Configurações salvas' },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['config'] }),
  })
}

export const reais = (v: number) =>
  'R$ ' + (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
