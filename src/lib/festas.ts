import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { avisar } from './avisos'
import type { Parametros } from './config'
import { hoje } from './datas'
import { ativo, type Filho } from './filhos'
import type { Lancamento } from './financas'

export type Tarefa = { id: string; t: string; ok: boolean; prazo: string | null; resp: string | null }
export type Custo = { id: string; d: string; v: number; pg: boolean; lanc: string | null }
export type Material = { id: string; t: string; q: number | null; un: string | null; quem: string | null; ok: boolean; est: boolean }

export type Festa = {
  id: string
  nome: string
  tipo: string
  data: string
  hora: string | null
  orixa: string | null
  filho_id: string | null
  responsaveis: string | null
  cota: number
  contribuicao_dono: number
  obs: string | null
  tarefas: Tarefa[]
  custos: Custo[]
  materiais: Material[]
}

export type Contribuicao = { festa_id: string; filho_id: string; devido: number; dono: boolean }

export const novoId = () => crypto.randomUUID()

/** Data D menos N dias, em AAAA-MM-DD. */
export function menosDias(d: string, n: number) {
  const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) - n)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Tarefas iniciais vindas do modelo do tipo de festa (ou do modelo padrão). */
export function tarefasDoModelo(par: Parametros, tipo: string, data: string): Tarefa[] {
  const modelo = par.festas.tarefas_por_tipo[tipo] ?? par.festas.tarefas_por_tipo.padrao ?? []
  return modelo.map((m) => ({ id: novoId(), t: m.tarefa, ok: false, resp: null, prazo: m.prazo_dias != null ? menosDias(data, m.prazo_dias) : null }))
}

/** Pagamentos de contribuição da festa (lançamentos de entrada com origem 'festa'). */
export const pagamentosDa = (ls: Lancamento[], festaId: string) => ls.filter((l) => l.origem === 'festa' && l.origem_id === festaId)

export function resumoFesta(f: Festa, ls: Lancamento[]) {
  const custos = f.custos.reduce((s, c) => s + Number(c.v), 0)
  const pagos = f.custos.filter((c) => c.pg).reduce((s, c) => s + Number(c.v), 0)
  const arrecadado = pagamentosDa(ls, f.id).reduce((s, l) => s + Number(l.valor), 0)
  const tarefasOk = f.tarefas.filter((t) => t.ok).length
  return { custos, pagos, arrecadado, tarefasOk, tarefas: f.tarefas.length }
}

/** Tarefas com prazo vencido em festas que ainda não aconteceram. */
export function tarefasAtrasadas(festas: Festa[]) {
  const t = hoje()
  return festas.filter((f) => f.data >= t).flatMap((f) => f.tarefas.filter((x) => !x.ok && x.prazo && x.prazo < t).map((x) => ({ festa: f, tarefa: x })))
}

/** Ajodúns (aniversários de feitura) nos próximos N dias que ainda não têm festa marcada. */
export function ajodunsChegando(filhos: Filho[], festas: Festa[], dias = 120) {
  const t = hoje()
  const fim = menosDias(t, -dias)
  const out: { filho: Filho; data: string; anos: number }[] = []
  for (const f of filhos.filter((x) => ativo(x) && x.feitura)) {
    for (const ano of [+t.slice(0, 4), +t.slice(0, 4) + 1]) {
      const data = `${ano}${f.feitura!.slice(4, 10)}`
      const anos = ano - +f.feitura!.slice(0, 4)
      if (anos > 0 && data >= t && data <= fim && !festas.some((x) => x.filho_id === f.id && x.data.slice(0, 4) === String(ano))) out.push({ filho: f, data, anos })
    }
  }
  return out.sort((a, b) => a.data.localeCompare(b.data))
}

// ---------- consultas ----------

export function useFestas() {
  return useQuery({
    queryKey: ['festas', 'lista'],
    queryFn: async () => {
      const { data, error } = await supabase.from('festas').select('*').order('data')
      if (error) throw error
      return data as Festa[]
    },
  })
}

export function useContribuicoes(festaId: string) {
  return useQuery({
    queryKey: ['festas', 'contrib', festaId],
    queryFn: async () => {
      const { data, error } = await supabase.from('contribuicoes').select('*').eq('festa_id', festaId)
      if (error) throw error
      return data as Contribuicao[]
    },
  })
}

// ---------- gravações ----------

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

function useMudar<T>(fn: (x: T) => Promise<void>, aviso: string | ((x: T) => string)) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: typeof aviso === 'string' ? { aviso } : undefined,
    onSuccess: (_d, x) => {
      if (typeof aviso === 'function') avisar(aviso(x))
      qc.invalidateQueries({ queryKey: ['festas'] })
      qc.invalidateQueries({ queryKey: ['fin'] })
      qc.invalidateQueries({ queryKey: ['estoque'] })
    },
  })
}

type DadosFesta = Partial<Omit<Festa, 'id' | 'tarefas' | 'custos' | 'materiais'>>

/** Cria a festa já com as tarefas do modelo e as contribuições de cada filho. */
export const useCriarFesta = () =>
  useMudar(async ({ dados, par, filhos }: { dados: DadosFesta & { nome: string; tipo: string; data: string }; par: Parametros; filhos: Filho[] }) => {
    const { data, error } = await supabase
      .from('festas')
      .insert({ ...dados, tarefas: tarefasDoModelo(par, dados.tipo, dados.data) })
      .select('id')
      .single()
    if (error) throw error
    await sincronizarContribuicoes(data.id as string, dados, filhos)
  }, 'Festa criada')

export const useSalvarFesta = () =>
  useMudar(async ({ id, dados, filhos }: { id: string; dados: DadosFesta; filhos: Filho[] }) => {
    ok(await supabase.from('festas').update(dados).eq('id', id))
    await sincronizarContribuicoes(id, dados, filhos)
  }, 'Festa salva')

/** Garante uma linha de contribuição por filho ativo (quando há cota) e a do dono do ajodún. */
async function sincronizarContribuicoes(festaId: string, d: DadosFesta, filhos: Filho[]) {
  const cota = Number(d.cota) || 0
  const linhas = filhos
    .filter((f) => ativo(f) && f.id !== d.filho_id)
    .filter(() => cota > 0)
    .map((f) => ({ festa_id: festaId, filho_id: f.id, devido: cota, dono: false }))
  if (d.filho_id) linhas.push({ festa_id: festaId, filho_id: d.filho_id, devido: Number(d.contribuicao_dono) || 0, dono: true })
  ok(await supabase.from('contribuicoes').delete().eq('festa_id', festaId).not('filho_id', 'in', `(${linhas.map((l) => l.filho_id).join(',') || '00000000-0000-0000-0000-000000000000'})`))
  if (linhas.length) ok(await supabase.from('contribuicoes').upsert(linhas))
}

export const useExcluirFesta = () => useMudar(async (id: string) => ok(await supabase.from('festas').delete().eq('id', id)), 'Festa excluída')

/** Atualiza tarefas, custos ou materiais (listas guardadas dentro da festa). */
export const useAtualizarListas = () =>
  useMudar(async ({ id, ...listas }: { id: string; tarefas?: Tarefa[]; custos?: Custo[]; materiais?: Material[]; aviso?: string }) => {
    const { aviso: _a, ...so } = listas
    void _a
    ok(await supabase.from('festas').update(so).eq('id', id))
  }, (x) => x.aviso ?? 'Festa atualizada')

/** Marca um custo como pago (vira saída no caixa) ou desfaz. */
export const usePagarCusto = () =>
  useMudar(async ({ festa, custo }: { festa: Festa; custo: Custo }) => {
    let lanc: string | null = null
    if (custo.pg && custo.lanc) ok(await supabase.from('lancamentos').delete().eq('id', custo.lanc))
    if (!custo.pg) {
      const { data, error } = await supabase
        .from('lancamentos')
        .insert({ tipo: 'saida', origem: 'festa_custo', origem_id: festa.id, categoria: 'Festas', descricao: `${festa.nome}: ${custo.d}`, valor: custo.v, data: hoje() })
        .select('id')
        .single()
      if (error) throw error
      lanc = data.id as string
    }
    const custos = festa.custos.map((c) => (c.id === custo.id ? { ...c, pg: !custo.pg, lanc } : c))
    ok(await supabase.from('festas').update({ custos }).eq('id', festa.id))
  }, ({ custo }) => (custo.pg ? 'Pagamento do custo desfeito' : 'Custo pago e lançado no caixa'))

/** Pagamento de contribuição (de um filho ou de outra pessoa). Entra no caixa. */
export const useContribuir = () =>
  useMudar(async ({ festa, filho_id, quem, valor, data }: { festa: Festa; filho_id: string | null; quem: string; valor: number; data: string }) => {
    ok(
      await supabase.from('lancamentos').insert({
        tipo: 'entrada', origem: 'festa', origem_id: festa.id, filho_id, categoria: 'Festas',
        descricao: `Contribuição de ${quem} — ${festa.nome}`, valor, data,
      }),
    )
  }, 'Contribuição registrada')

export const useExcluirPagamento = () =>
  useMudar(async (id: string) => ok(await supabase.from('lancamentos').delete().eq('id', id)), 'Pagamento excluído')
