import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { normalizar, type Campo, type Valores } from './campos'
import { hoje } from './datas'

export type Almox = { id: string; nome: string; ordem: number }

export type Item = {
  id: string
  nome: string
  categoria: string | null
  unidade: string
  qtd: number
  minimo: number | null
  valor: number | null
  almox_id: string | null
  local: string | null
  obs: string | null
}

export type Movimento = {
  id: string
  item_id: string
  tipo: 'entrada' | 'saida' | 'transferencia'
  qtd: number
  data: string
  motivo: string | null
  valor_unit: number | null
  festa_id: string | null
  de_almox: string | null
  para_almox: string | null
}

export const baixo = (i: Item) => i.minimo != null && Number(i.qtd) <= Number(i.minimo)
export const fq = (n: number | null | undefined) => (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 })

/** Categoria do gasto quando a compra de um item é lançada no caixa. */
const CATEGORIA_GASTO: Record<string, string> = {
  Velas: 'Velas e ervas',
  'Ervas e folhas': 'Velas e ervas',
  Defumação: 'Velas e ervas',
  Bebidas: 'Bebidas',
  'Grãos e farinhas': 'Comida',
  Frutas: 'Comida',
  Limpeza: 'Manutenção da casa',
}
export const categoriaGasto = (cat: string | null) => CATEGORIA_GASTO[cat ?? ''] ?? 'Material de função'

export function camposItem(categorias: string[], unidades: string[], almox: string[]): Campo[] {
  return [
    { k: 'nome', rotulo: 'Item', obrigatorio: true, dica: 'Ex.: Vela branca de 7 dias', exemplo: 'Vela branca de 7 dias' },
    { k: 'categoria', rotulo: 'Categoria', tipo: 'lista', opcoes: categorias, exemplo: 'Velas' },
    { k: 'qtd', rotulo: 'Quantidade atual', tipo: 'numero', apelidos: ['quantidade'], exemplo: '20' },
    { k: 'unidade', rotulo: 'Unidade', tipo: 'lista', opcoes: unidades, exemplo: 'un' },
    { k: 'minimo', rotulo: 'Avisar quando chegar a', tipo: 'numero', apelidos: ['minimo', 'estoque minimo'], exemplo: '5' },
    { k: 'valor', rotulo: 'Valor de cada unidade (R$)', tipo: 'numero', apelidos: ['valor', 'preco'], exemplo: '12,50' },
    { k: 'almox_nome', rotulo: 'Almoxarifado', tipo: 'lista', opcoes: almox, apelidos: ['almoxarifado'], exemplo: almox[0] ?? '' },
    { k: 'local', rotulo: 'Lugar dentro do almoxarifado', dica: 'Ex.: prateleira de cima, caixa 2' },
    { k: 'obs', rotulo: 'Observações', tipo: 'area' },
  ]
}

/** Troca o nome do almoxarifado pelo id. */
export function itemParaBanco(v: Valores, almox: Almox[]): Valores {
  const { almox_nome, ...resto } = v
  const a = almox.find((x) => normalizar(x.nome) === normalizar(String(almox_nome ?? '')))
  return { ...resto, unidade: resto.unidade || 'un', almox_id: a?.id ?? null }
}

// ---------- consultas ----------

function useTabela<T>(nome: string, ordem: string, asc = true) {
  return useQuery({
    queryKey: ['estoque', nome],
    queryFn: async () => {
      const { data, error } = await supabase.from(nome).select('*').order(ordem, { ascending: asc })
      if (error) throw error
      return data as T[]
    },
  })
}

export const useAlmox = () => useTabela<Almox>('almoxarifados', 'ordem')
export const useItens = () => useTabela<Item>('itens', 'nome')
export const useMovimentos = () => useTabela<Movimento>('movimentos', 'criado_em', false)

// ---------- gravações ----------

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

function useMudar<T>(fn: (x: T) => Promise<void>, aviso: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { aviso },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['estoque'] })
      qc.invalidateQueries({ queryKey: ['fin'] })
      qc.invalidateQueries({ queryKey: ['festas'] })
    },
  })
}

/**
 * Salva o item. Ao editar: mudança de quantidade vira um ajuste (entrada ou saída);
 * mudança de almoxarifado vira uma transferência no histórico.
 */
export const useSalvarItem = () =>
  useMudar(async ({ item, dados, almox }: { item?: Item; dados: Valores; almox: Almox[] }) => {
    const nova = Number(dados.qtd) || 0
    if (!item) {
      const { data, error } = await supabase.from('itens').insert({ ...dados, qtd: 0 }).select('id').single()
      if (error) throw error
      if (nova) ok(await supabase.from('movimentos').insert({ item_id: data.id, tipo: 'entrada', qtd: nova, motivo: 'Cadastro inicial', data: hoje() }))
      return
    }
    const { qtd: _ignorado, ...semQtd } = dados
    void _ignorado
    ok(await supabase.from('itens').update(semQtd).eq('id', item.id))
    const dif = Math.round((nova - Number(item.qtd)) * 1000) / 1000
    if (dif) ok(await supabase.from('movimentos').insert({ item_id: item.id, tipo: dif > 0 ? 'entrada' : 'saida', qtd: Math.abs(dif), motivo: 'Ajuste de contagem', data: hoje() }))
    if ((dados.almox_id ?? null) !== item.almox_id) {
      const nome = (id: string | null | undefined) => almox.find((a) => a.id === id)?.nome ?? 'sem almoxarifado'
      ok(
        await supabase.from('movimentos').insert({
          item_id: item.id, tipo: 'transferencia', qtd: Number(item.qtd), data: hoje(),
          de_almox: nome(item.almox_id), para_almox: nome(dados.almox_id as string | null),
          motivo: `Transferido de ${nome(item.almox_id)} para ${nome(dados.almox_id as string | null)}`,
        }),
      )
    }
  }, 'Item salvo')

export const useExcluirItem = () => useMudar(async (id: string) => ok(await supabase.from('itens').delete().eq('id', id)), 'Item excluído')

export const useImportarItens = () =>
  useMudar(async (linhas: Valores[]) => {
    for (const v of linhas) {
      const { qtd, ...resto } = v
      const { data, error } = await supabase.from('itens').insert({ ...resto, qtd: 0 }).select('id').single()
      if (error) throw error
      if (Number(qtd)) ok(await supabase.from('movimentos').insert({ item_id: data.id, tipo: 'entrada', qtd: Number(qtd), motivo: 'Importação da planilha', data: hoje() }))
    }
  }, 'Importação concluída')

/** Entrada ou saída. A entrada pode atualizar o valor do item e virar gasto no caixa. */
export const useMovimentar = () =>
  useMudar(
    async (x: { item: Item; tipo: 'entrada' | 'saida'; qtd: number; data: string; motivo: string | null; valor_unit?: number | null; festa_id?: string | null; lancarGasto?: boolean }) => {
      ok(
        await supabase.from('movimentos').insert({
          item_id: x.item.id, tipo: x.tipo, qtd: x.qtd, data: x.data, motivo: x.motivo,
          valor_unit: x.valor_unit ?? x.item.valor ?? null, festa_id: x.festa_id ?? null,
        }),
      )
      if (x.tipo === 'entrada' && x.valor_unit) ok(await supabase.from('itens').update({ valor: x.valor_unit }).eq('id', x.item.id))
      if (x.tipo === 'entrada' && x.lancarGasto && x.valor_unit) {
        ok(
          await supabase.from('lancamentos').insert({
            tipo: 'saida', origem: 'estoque', origem_id: x.item.id, categoria: categoriaGasto(x.item.categoria),
            descricao: `${x.item.nome} (${fq(x.qtd)} ${x.item.unidade})`,
            valor: Math.round(x.valor_unit * x.qtd * 100) / 100, data: x.data,
          }),
        )
      }
    },
    'Movimentação registrada',
  )

export const useDesfazerMovimento = () =>
  useMudar(async (id: string) => ok(await supabase.from('movimentos').delete().eq('id', id)), 'Movimentação desfeita')

/** Lista de almoxarifados: renomeia, cria e apaga (os itens de um apagado ficam "sem almoxarifado"). */
export const useSalvarAlmox = () =>
  useMudar(async ({ atuais, nomes }: { atuais: Almox[]; nomes: string[] }) => {
    const limpos = nomes.map((n) => n.trim()).filter(Boolean)
    for (const [i, nome] of limpos.entries()) {
      const a = atuais[i]
      if (a) ok(await supabase.from('almoxarifados').update({ nome, ordem: i + 1 }).eq('id', a.id))
      else ok(await supabase.from('almoxarifados').insert({ nome, ordem: i + 1 }))
    }
    for (const a of atuais.slice(limpos.length)) ok(await supabase.from('almoxarifados').delete().eq('id', a.id))
  }, 'Almoxarifados salvos')

/** Recebe um material doado para uma festa: soma no item de mesmo nome ou cria o item. */
export async function entradaDeDoacao(m: { t: string; q?: number; un?: string; quem?: string }, festa: { id: string; nome: string }) {
  const { data: achados, error } = await supabase.from('itens').select('id, nome').ilike('nome', m.t.trim())
  if (error) throw error
  let itemId = achados?.[0]?.id as string | undefined
  if (!itemId) {
    const r = await supabase.from('itens').insert({ nome: m.t.trim(), unidade: m.un || 'un', qtd: 0 }).select('id').single()
    if (r.error) throw r.error
    itemId = r.data.id as string
  }
  ok(
    await supabase.from('movimentos').insert({
      item_id: itemId, tipo: 'entrada', qtd: Number(m.q) || 1, data: hoje(), festa_id: festa.id,
      motivo: `Doação — ${festa.nome}${m.quem ? ` (${m.quem})` : ''}`,
    }),
  )
}
