import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { normalizar, type Campo, type Valores } from './campos'
import { ORIXAS, type Filho } from './filhos'

export type Cliente = {
  id: string
  nome: string
  tel: string | null
  nasc: string | null
  orixa: string | null
  como_conheceu: string | null
  indicado_por: string | null
  obs: string | null
}

export type Mapa = { t?: string; l?: string; r?: string; b?: string; g?: string[] }

export type Jogo = {
  id: string
  cliente_id: string | null
  filho_id: string | null
  data: string | null
  hora: string | null
  valor: number
  situacao: 'Marcado' | 'Realizado' | 'Faltou' | 'Cancelado' | 'Na fila'
  pago: boolean
  forma: string | null
  nasc: string | null
  mapa: Mapa
  disse: string | null
  ebo: string | null
  ebo_valor: number | null
  retorno: string | null
  obs: string | null
  criado_em: string
}

export const SITUACOES: Jogo['situacao'][] = ['Marcado', 'Realizado', 'Faltou', 'Cancelado', 'Na fila']
export const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Outro']

/** Campos do cadastro de cliente. Servem ao formulário e ao importador. */
export function camposCliente(filhos: string[]): Campo[] {
  return [
    { k: 'nome', rotulo: 'Nome', obrigatorio: true, exemplo: 'João Pereira' },
    { k: 'tel', rotulo: 'WhatsApp', tipo: 'tel', apelidos: ['telefone', 'celular'], exemplo: '48 98888-7777' },
    { k: 'nasc', rotulo: 'Nascimento', tipo: 'data', apelidos: ['data de nascimento'], exemplo: '03/05/1985' },
    { k: 'orixa', rotulo: 'Orixá que respondeu no jogo', tipo: 'lista', opcoes: ORIXAS, apelidos: ['orixa'] },
    { k: 'como_conheceu', rotulo: 'Como conheceu a casa', dica: 'Ex.: Instagram, passou na rua', exemplo: 'Instagram' },
    { k: 'indicado_nome', rotulo: 'Indicado por (filho da casa)', tipo: 'lista', opcoes: filhos, apelidos: ['indicado por', 'indicacao'] },
    { k: 'obs', rotulo: 'Observações', tipo: 'area' },
  ]
}

/** Troca o nome do filho que indicou pelo id. */
export function clienteParaBanco(v: Valores, filhos: Filho[]): Valores {
  const { indicado_nome, ...resto } = v
  const nome = String(indicado_nome ?? '').trim()
  const f = nome ? filhos.find((x) => normalizar(x.nome) === normalizar(nome)) : undefined
  return { ...resto, indicado_por: f?.id ?? null, como_conheceu: resto.como_conheceu ?? (nome && !f ? `Indicação de ${nome}` : null) }
}

// ---------- somatória da data de nascimento ----------

const reduzir = (n: number) => {
  while (n > 16) n = String(n).split('').reduce((s, d) => s + +d, 0)
  return n
}

/** 25/07/1997 → pares 25, 07, 19, 97; esquerda 2+0+1+9 = 12; direita 5+7+9+7 = 28 → 10; total 148 → 13. */
export function somatoria(nasc?: string | null) {
  if (!nasc || nasc.length < 10) return null
  const pares = [nasc.slice(8, 10), nasc.slice(5, 7), nasc.slice(0, 2), nasc.slice(2, 4)]
  const L = pares.reduce((s, p) => s + +p[0], 0)
  const R = pares.reduce((s, p) => s + +p[1], 0)
  const T = pares.reduce((s, p) => s + +p, 0)
  return { pares, L, R, T, l: reduzir(L), r: reduzir(R), t: reduzir(T) }
}

/** Letra do arquivo A–Z (sem acento; # para o resto). */
export const letra = (nome: string) => {
  const c = normalizar(nome).charAt(0).toUpperCase()
  return /[A-Z]/.test(c) ? c : '#'
}

export const soDigitos = (t: string | null | undefined) => String(t ?? '').replace(/\D/g, '')

// ---------- consultas ----------

export function useClientes() {
  return useQuery({
    queryKey: ['buzios', 'clientes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('clientes').select('*').order('nome')
      if (error) throw error
      return data as Cliente[]
    },
  })
}

export function useJogos() {
  return useQuery({
    queryKey: ['buzios', 'jogos'],
    queryFn: async () => {
      const { data, error } = await supabase.from('jogos').select('*').order('data', { ascending: false, nullsFirst: false })
      if (error) throw error
      return data as Jogo[]
    },
  })
}

/** Nome e telefone de quem jogou. */
export function pessoaDoJogo(j: Jogo, clientes: Cliente[], filhos: Filho[]) {
  const p = j.cliente_id ? clientes.find((c) => c.id === j.cliente_id) : filhos.find((f) => f.id === j.filho_id)
  return { nome: p?.nome ?? '(removido)', tel: p?.tel ?? null, nasc: p?.nasc ?? null, ehFilho: !!j.filho_id }
}

/** Jogos e retornos para a Agenda e o Início. */
export function itensBuzios(jogos: Jogo[], clientes: Cliente[], filhos: Filho[]) {
  const out: { data: string; texto: string }[] = []
  for (const j of jogos) {
    const nome = pessoaDoJogo(j, clientes, filhos).nome
    if (j.data && (j.situacao === 'Marcado' || j.situacao === 'Realizado'))
      out.push({ data: j.data, texto: `Búzios: ${nome}${j.hora ? ` · ${j.hora.slice(0, 5)}` : ''}` })
    if (j.retorno) out.push({ data: j.retorno, texto: `Retorno de ${nome} (búzios)` })
  }
  return out
}

// ---------- gravações ----------

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

function useMudar<T, R = void>(fn: (x: T) => Promise<R>, aviso: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { aviso },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['buzios'] })
      qc.invalidateQueries({ queryKey: ['fin'] })
    },
  })
}

export const useSalvarCliente = () =>
  useMudar(async ({ id, dados }: { id?: string; dados: Valores }) => {
    ok(id ? await supabase.from('clientes').update(dados).eq('id', id) : await supabase.from('clientes').insert(dados))
  }, 'Cliente salvo')

export const useExcluirCliente = () =>
  useMudar(async (id: string) => ok(await supabase.from('clientes').delete().eq('id', id)), 'Cliente excluído')

export const useImportarClientes = () =>
  useMudar(async (linhas: Valores[]) => ok(await supabase.from('clientes').insert(linhas)), 'Importação concluída')

/** Salva o jogo. Se for de um cliente novo, cadastra o cliente junto. Devolve o id do jogo. */
export const useSalvarJogo = () =>
  useMudar(async ({ id, jogo, clienteNovo }: { id?: string; jogo: Valores; clienteNovo?: Valores }): Promise<string> => {
    const dados = { ...jogo }
    if (clienteNovo) {
      const { data, error } = await supabase.from('clientes').insert(clienteNovo).select('id').single()
      if (error) throw error
      dados.cliente_id = data.id
      dados.filho_id = null
    }
    if (id) {
      ok(await supabase.from('jogos').update(dados).eq('id', id))
      return id
    }
    const { data, error } = await supabase.from('jogos').insert(dados).select('id').single()
    if (error) throw error
    return data.id as string
  }, 'Jogo salvo')

export const useAtualizarJogo = (aviso = 'Jogo atualizado') =>
  useMudar(async ({ id, dados }: { id: string; dados: Valores }) => ok(await supabase.from('jogos').update(dados).eq('id', id)), aviso)

export const useExcluirJogo = () =>
  useMudar(async (id: string) => ok(await supabase.from('jogos').delete().eq('id', id)), 'Jogo excluído')
