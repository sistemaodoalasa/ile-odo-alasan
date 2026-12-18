import { lerData } from './datas'

/**
 * Definição de um campo. A mesma lista desenha o formulário e alimenta o importador de planilha.
 * - texto, area, tel: texto livre
 * - data: AAAA-MM-DD (na planilha, aceita DD/MM/AAAA)
 * - numero: aceita vírgula decimal
 * - lista: texto com sugestões (opcoes); aceita valor fora da lista
 * - escolha: só valores de opcoes
 * - sim: verdadeiro/falso
 * - multi: várias opções (text[]); na planilha, separadas por vírgula ou |
 */
export type TipoCampo = 'texto' | 'area' | 'tel' | 'senha' | 'data' | 'mes' | 'hora' | 'numero' | 'lista' | 'escolha' | 'sim' | 'multi'

export type Campo = {
  k: string
  rotulo: string
  tipo?: TipoCampo
  opcoes?: string[]
  obrigatorio?: boolean
  dica?: string
  secao?: string // abre um bloco com título no formulário
  apelidos?: string[] // outros nomes aceitos na planilha
  exemplo?: string // valor de exemplo no modelo de planilha
}

export type Valores = Record<string, unknown>

/** Normaliza para comparar cabeçalhos: minúsculas, sem acento, só letras e números. */
export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export function numero(t: string): number | null {
  const s = t.trim().replace(/[R$\s]/g, '')
  if (!s) return null
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s)
  return Number.isFinite(n) ? n : null
}

const SIM = ['sim', 's', 'x', 'true', '1', 'yes', 'y']

/** Converte o texto de uma célula para o tipo do campo. Devolve [valor, erro]. */
export function converter(c: Campo, bruto: string): [unknown, string | null] {
  const t = (bruto ?? '').trim()
  if (!t) return [c.tipo === 'sim' ? false : c.tipo === 'multi' ? [] : null, c.obrigatorio ? `${c.rotulo} vazio` : null]
  switch (c.tipo) {
    case 'data': {
      const d = lerData(t)
      return d ? [d, null] : [null, `${c.rotulo}: data inválida "${t}"`]
    }
    case 'mes': {
      // aceita AAAA-MM ou MM/AAAA
      let ano = '', mes = ''
      const a = t.match(/^(\d{4})-(\d{1,2})$/)
      const b = t.match(/^(\d{1,2})\/(\d{4})$/)
      if (a) [ano, mes] = [a[1], a[2]]
      else if (b) [ano, mes] = [b[2], b[1]]
      return ano && +mes >= 1 && +mes <= 12
        ? [`${ano}-${mes.padStart(2, '0')}`, null]
        : [null, `${c.rotulo}: mês inválido "${t}"`]
    }
    case 'numero': {
      const n = numero(t)
      return n === null ? [null, `${c.rotulo}: número inválido "${t}"`] : [n, null]
    }
    case 'sim':
      return [SIM.includes(normalizar(t)), null]
    case 'multi':
      return [t.split(/[,|;]/).map((x) => x.trim()).filter(Boolean), null]
    case 'escolha': {
      const o = c.opcoes?.find((x) => normalizar(x) === normalizar(t))
      return o ? [o, null] : [null, `${c.rotulo}: "${t}" não está na lista`]
    }
    default:
      return [t, null]
  }
}

/** Texto legível de qualquer erro (os do Supabase não são instâncias de Error). */
export function mensagemErro(err: unknown): string {
  if (!err) return ''
  if (typeof err === 'string') return err
  const e = err as { message?: string; details?: string; hint?: string; code?: string }
  if (e.code === '42501' || /row-level security/i.test(e.message ?? '')) return 'Você não tem permissão para alterar este módulo.'
  return [e.message, e.details, e.hint].filter(Boolean).join(' — ') || String(err)
}

/** Valor vazio → null, para o banco. */
export function limpar(campos: Campo[], v: Valores): Valores {
  const out: Valores = {}
  for (const c of campos) {
    const x = v[c.k]
    if (c.tipo === 'sim') out[c.k] = !!x
    else if (c.tipo === 'multi') out[c.k] = Array.isArray(x) ? x : []
    else if (c.tipo === 'numero') out[c.k] = x === '' || x == null ? null : typeof x === 'number' ? x : numero(String(x))
    else out[c.k] = x === '' || x == null ? null : x
  }
  return out
}
