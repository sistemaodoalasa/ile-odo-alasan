const p2 = (n: number) => String(n).padStart(2, '0')

/** Data de hoje no fuso do aparelho, em AAAA-MM-DD. */
export function hoje(): string {
  const d = new Date()
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
}

/** AAAA-MM-DD → DD/MM/AAAA */
export const br = (s?: string | null) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '')

/** AAAA-MM-DD → DD/MM */
export const ddmm = (s?: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}` : '')

/** Anos completos entre uma data e a referência (padrão: hoje). */
export function anosDesde(data?: string | null, ref = hoje()): number | null {
  if (!data) return null
  let a = +ref.slice(0, 4) - +data.slice(0, 4)
  if (ref.slice(5) < data.slice(5, 10)) a--
  return a
}

export const OBRIGACOES = [1, 3, 7, 14, 21] as const

/** Data prevista da obrigação de N anos, a partir da feitura. */
export const dataObrigacao = (feitura: string, anos: number) => `${+feitura.slice(0, 4) + anos}${feitura.slice(4, 10)}`

// ---------- meses (AAAA-MM) ----------

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

export const mesAtual = () => hoje().slice(0, 7)

export const nomeMes = (m: string) => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`

export const mesCurto = (m: string) => `${MESES[+m.slice(5, 7) - 1].slice(0, 3)}/${m.slice(2, 4)}`

export function addMes(m: string, k: number): string {
  const d = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + k, 1)
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`
}

/** Meses de a até b, inclusive (no máximo 600). */
export function mesesEntre(a: string, b: string): string[] {
  const out: string[] = []
  for (let m = a; m <= b && out.length < 600; m = addMes(m, 1)) out.push(m)
  return out
}

export function fimDoMes(m: string): string {
  const d = new Date(+m.slice(0, 4), +m.slice(5, 7), 0)
  return `${m}-${p2(d.getDate())}`
}

/** Aceita DD/MM/AAAA, DD-MM-AAAA ou AAAA-MM-DD. Devolve AAAA-MM-DD ou null. */
export function lerData(t: string): string | null {
  const s = t.trim()
  if (!s) return null
  let ano: number, mes: number, dia: number
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) [ano, mes, dia] = [+m[1], +m[2], +m[3]]
  else {
    m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
    if (!m) return null
    ;[dia, mes, ano] = [+m[1], +m[2], +m[3]]
    if (ano < 100) ano += ano > 30 ? 1900 : 2000
  }
  // Recusa datas que não existem, como 31/02.
  const d = new Date(ano, mes - 1, dia)
  if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null
  return `${ano}-${p2(mes)}-${p2(dia)}`
}
