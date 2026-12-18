import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Valores } from './campos'
import type { Parametros } from './config'
import { addMes, br, fimDoMes, hoje, mesAtual, mesesEntre, nomeMes } from './datas'
import type { Filho } from './filhos'

export type Mensalidade = {
  id: string
  filho_id: string
  mes: string
  situacao: 'pago' | 'nao_devido'
  valor: number | null
  data: string | null
  motivo: string | null
}

export type Lancamento = {
  id: string
  tipo: 'entrada' | 'saida'
  categoria: string
  descricao: string
  valor: number
  data: string
  origem: string
  origem_id: string | null
  competencia: string | null
  grupo: string | null
  filho_id: string | null
}

export type ContaFixa = {
  id: string
  descricao: string
  categoria: string
  valor: number
  dia: number
  inicio: string
  fim: string | null
}

export type Compra = {
  id: string
  descricao: string
  categoria: string
  data: string
  forma: 1 | 2
  partes: { filho_id: string; valor: number }[]
}

export const reais = (v: number | null | undefined) =>
  'R$ ' + (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// ---------- consultas (todas sob a chave 'fin', para recarregar juntas) ----------

function useTabela<T>(nome: string, select = '*', ordem?: string) {
  return useQuery({
    queryKey: ['fin', nome],
    queryFn: async () => {
      let q = supabase.from(nome).select(select)
      if (ordem) q = q.order(ordem)
      const { data, error } = await q
      if (error) throw error
      return data as unknown as T[]
    },
  })
}

export const useMensalidades = () => useTabela<Mensalidade>('mensalidades')
export const useLancamentos = () => useTabela<Lancamento>('lancamentos', '*', 'data')
export const useContasFixas = () => useTabela<ContaFixa>('contas_fixas', '*', 'descricao')
export const useCompras = () => useTabela<Compra>('compras_filhos', '*, partes:compras_filhos_partes(filho_id, valor)', 'data')

// ---------- gravações ----------

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

function useMudar<T>(fn: (x: T) => Promise<void>, aviso: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, meta: { aviso }, onSuccess: () => qc.invalidateQueries({ queryKey: ['fin'] }) })
}

export const usePagarMensalidade = () =>
  useMudar(async (x: { filho_id: string; mes: string; valor: number; data: string }) =>
    ok(await supabase.from('mensalidades').insert({ ...x, situacao: 'pago' })), 'Pagamento registrado')

export const useNaoDevido = () =>
  useMudar(async (x: { filho_id: string; mes: string; motivo: string | null }) =>
    ok(await supabase.from('mensalidades').insert({ ...x, situacao: 'nao_devido' })), 'Marcado como não devido')

export const useDesfazerMensalidade = () =>
  useMudar(async (id: string) => ok(await supabase.from('mensalidades').delete().eq('id', id)), 'Mensalidade desfeita')

/** Gasto ou entrada avulsa. Com parcelas > 1, cria uma linha por mês. */
export const useSalvarLancamento = () =>
  useMudar(async (x: { tipo: 'entrada' | 'saida'; origem: string; dados: Valores; parcelas?: number }) => {
    const n = Math.max(1, Math.round(x.parcelas ?? 1))
    const total = Number(x.dados.valor) || 0
    const base = Math.floor((total / n) * 100) / 100
    const grupo = n > 1 ? crypto.randomUUID() : null
    const data0 = String(x.dados.data)
    const linhas = Array.from({ length: n }, (_, i) => {
      const mes = addMes(data0.slice(0, 7), i)
      const dia = Math.min(+data0.slice(8, 10), +fimDoMes(mes).slice(8, 10))
      return {
        tipo: x.tipo,
        origem: x.origem,
        categoria: x.dados.categoria,
        descricao: n > 1 ? `${x.dados.descricao} (${i + 1}/${n})` : x.dados.descricao,
        // a última parcela absorve os centavos
        valor: i === n - 1 ? Math.round((total - base * (n - 1)) * 100) / 100 : base,
        data: `${mes}-${String(dia).padStart(2, '0')}`,
        filho_id: x.dados.filho_id ?? null,
        grupo,
      }
    })
    ok(await supabase.from('lancamentos').insert(linhas))
  }, 'Lançamento salvo')

export const useExcluirLancamento = () =>
  useMudar(async (x: { id: string; grupo?: string | null }) =>
    ok(x.grupo ? await supabase.from('lancamentos').delete().eq('grupo', x.grupo) : await supabase.from('lancamentos').delete().eq('id', x.id)), 'Lançamento excluído')

export const useSalvarContaFixa = () =>
  useMudar(async ({ id, dados }: { id?: string; dados: Valores }) =>
    ok(id ? await supabase.from('contas_fixas').update(dados).eq('id', id) : await supabase.from('contas_fixas').insert(dados)), 'Conta fixa salva')

export const useExcluirContaFixa = () =>
  useMudar(async (id: string) => ok(await supabase.from('contas_fixas').delete().eq('id', id)), 'Conta fixa excluída')

export const usePagarContaFixa = () =>
  useMudar(async ({ conta, mes, data, valor }: { conta: ContaFixa; mes: string; data: string; valor: number }) =>
    ok(
      await supabase.from('lancamentos').insert({
        tipo: 'saida', origem: 'conta_fixa', origem_id: conta.id, competencia: mes,
        categoria: conta.categoria, descricao: `${conta.descricao} (${nomeMes(mes)})`, valor, data,
      }),
    ), 'Conta marcada como paga')

export const useDesfazerContaFixa = () =>
  useMudar(async ({ conta_id, mes }: { conta_id: string; mes: string }) =>
    ok(await supabase.from('lancamentos').delete().eq('origem', 'conta_fixa').eq('origem_id', conta_id).eq('competencia', mes)), 'Pagamento desfeito')

export const useSalvarCompra = () =>
  useMudar(async (x: { descricao: string; categoria: string; data: string; forma: 1 | 2; partes: { filho_id: string; valor: number }[] }) => {
    const { partes, ...compra } = x
    const { data, error } = await supabase.from('compras_filhos').insert(compra).select('id').single()
    if (error) throw error
    ok(await supabase.from('compras_filhos_partes').insert(partes.map((p) => ({ ...p, compra_id: data.id }))))
  }, 'Compra registrada')

export const useExcluirCompra = () =>
  useMudar(async (id: string) => {
    // apaga as partes primeiro, para os gatilhos limparem os lançamentos
    ok(await supabase.from('compras_filhos_partes').delete().eq('compra_id', id))
    ok(await supabase.from('compras_filhos').delete().eq('id', id))
  }, 'Compra excluída')

// ---------- cálculos ----------

/** O filho conta naquele mês? (entrou até o fim do mês e não saiu antes do começo) */
export const ativoNoMes = (f: Filho, m: string) =>
  (!f.entrada || f.entrada <= fimDoMes(m)) && (!f.saida || f.saida > `${m}-01`)

export function indexarMensalidades(ms: Mensalidade[]) {
  const idx = new Map<string, Mensalidade>()
  for (const m of ms) idx.set(`${m.filho_id}|${m.mes}`, m)
  return (filho_id: string, mes: string) => idx.get(`${filho_id}|${mes}`)
}

/** Meses em aberto de cada filho, do início da cobrança até o mês anterior ao atual. */
export function inadimplentes(filhos: Filho[], ms: Mensalidade[], inicio: string) {
  const achar = indexarMensalidades(ms)
  const ate = addMes(mesAtual(), -1)
  return filhos
    .map((f) => {
      const de = f.entrada && f.entrada.slice(0, 7) > inicio ? f.entrada.slice(0, 7) : inicio
      const meses = mesesEntre(de, ate).filter((m) => ativoNoMes(f, m) && !achar(f.id, m))
      return { filho: f, meses }
    })
    .filter((x) => x.meses.length > 0)
    .sort((a, b) => b.meses.length - a.meses.length)
}

export const sinal = (l: Lancamento) => (l.tipo === 'entrada' ? 1 : -1) * Number(l.valor)

export function saldoAte(ls: Lancamento[], inicial: number, data: string) {
  return ls.reduce((s, l) => (l.data <= data ? s + sinal(l) : s), Number(inicial) || 0)
}

export function contaPaga(ls: Lancamento[], conta_id: string, mes: string) {
  return ls.find((l) => l.origem === 'conta_fixa' && l.origem_id === conta_id && l.competencia === mes)
}

export const contaValeNoMes = (c: ContaFixa, m: string) => c.inicio <= m && (!c.fim || c.fim >= m)

/**
 * Saldo projetado no fim do mês `ate`:
 * saldo com tudo o que já está lançado até lá (inclui parcelas futuras)
 * + mensalidades ainda pendentes pelo valor mínimo, do mês atual até lá
 * − contas fixas ainda não pagas no mesmo período.
 */
export function saldoProjetado(p: { ls: Lancamento[]; ms: Mensalidade[]; contas: ContaFixa[]; filhos: Filho[]; par: Parametros; ate: string }) {
  const { ls, ms, contas, filhos, par, ate } = p
  const meses = mesesEntre(mesAtual(), ate)
  const achar = indexarMensalidades(ms)
  const minimo = Number(par.financas.mensalidade_minima) || 0
  let mensal = 0
  for (const m of meses) for (const f of filhos) if (ativoNoMes(f, m) && !achar(f.id, m)) mensal += minimo
  let fixas = 0
  for (const m of meses) for (const c of contas) if (contaValeNoMes(c, m) && !contaPaga(ls, c.id, m)) fixas += Number(c.valor)
  const base = saldoAte(ls, par.financas.saldo_inicial, fimDoMes(ate))
  return { total: base + mensal - fixas, base, mensal, fixas }
}

/** Resumo do mês para a prestação de contas. */
export function resumoMes(ls: Lancamento[], inicial: number, m: string) {
  const doMes = ls.filter((l) => l.data.slice(0, 7) === m)
  const somar = (tipo: 'entrada' | 'saida') => {
    const cat = new Map<string, number>()
    for (const l of doMes) if (l.tipo === tipo) cat.set(l.categoria, (cat.get(l.categoria) ?? 0) + Number(l.valor))
    return [...cat.entries()].sort((a, b) => b[1] - a[1])
  }
  const entradas = somar('entrada')
  const saidas = somar('saida')
  const te = entradas.reduce((s, x) => s + x[1], 0)
  const ts = saidas.reduce((s, x) => s + x[1], 0)
  const fim = saldoAte(ls, inicial, fimDoMes(m))
  return { entradas, saidas, te, ts, fim, inicio: fim - te + ts, lancamentos: doMes }
}

// ---------- WhatsApp ----------

export function numeroRecibo(id: string) {
  let n = 0
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) % 1_000_000
  return String(n).padStart(6, '0')
}

export function textoRecibo(par: Parametros, nome: string, referencia: string, valor: number, data: string, id: string) {
  const a = par.casa
  return [
    `*RECIBO nº ${numeroRecibo(id)}*`,
    a.razao_social || 'Ilé Odò Àlasán Àse Ògòdó',
    a.cnpj ? `CNPJ ${a.cnpj}` : '',
    '',
    `Recebemos de *${nome}* a quantia de *${reais(valor)}* referente a ${referencia}.`,
    '',
    `${a.cidade || 'Florianópolis'}, ${br(data)}.`,
    a.responsavel ? `${a.responsavel}${a.cargo_responsavel ? ' — ' + a.cargo_responsavel : ''}` : '',
    '',
    'Axé!',
  ]
    .filter((l, i, arr) => l !== '' || (arr[i - 1] ?? '') !== '')
    .join('\n')
}

export const textoCobranca = (nome: string, mes: string, valor: number) =>
  `Axé, ${nome.split(' ')[0]}! Passando para lembrar da mensalidade do Ilé referente a ${nomeMes(mes)} (${reais(valor)}). Agradecemos a colaboração.`

export const hojeISO = hoje
