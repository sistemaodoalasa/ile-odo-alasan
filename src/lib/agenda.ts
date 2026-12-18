import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Valores } from './campos'
import { ddmm, fimDoMes, nomeMes } from './datas'
import { ativo, type Filho } from './filhos'
import { contaValeNoMes, type ContaFixa, type Lancamento, contaPaga } from './financas'

export type Evento = { id: string; titulo: string; tipo: string; data: string; hora: string | null; obs: string | null }

export const TIPOS_EVENTO = ['Xirê / Festa', 'Função / Obrigação', 'Reunião', 'Outro']

/** Cor de cada tipo de item no calendário. */
export const CORES: Record<string, string> = {
  'Xirê / Festa': '#2f7a45',
  'Função / Obrigação': '#b3262d',
  Reunião: '#2d6fb5',
  Outro: '#87594a',
  aniversario: '#8e44ad',
  santo: '#d4a017',
  conta: '#b5603a',
  buzios: '#13867f',
  festa: '#d6457a',
}

export const LEGENDA: [string, string][] = [
  ['festa', 'festa'],
  ['Xirê / Festa', 'xirê'],
  ['Função / Obrigação', 'função'],
  ['Reunião', 'reunião'],
  ['aniversario', 'aniversário'],
  ['santo', 'anos de santo'],
  ['buzios', 'búzios'],
  ['conta', 'conta a pagar'],
]

export type Item = { cor: string; texto: string; evento?: Evento }

const OBR = [1, 3, 7, 14, 21]

/** Tudo o que acontece num dia: compromissos, aniversários, anos de santo e contas que vencem. */
export function itensDoDia(
  d: string,
  p: { eventos: Evento[]; filhos: Filho[]; contas?: ContaFixa[]; lancamentos?: Lancamento[]; buzios?: { data: string; texto: string }[]; festas?: { data: string; hora: string | null; nome: string }[] },
): Item[] {
  const out: Item[] = []
  const md = d.slice(5, 10)
  for (const e of p.eventos.filter((e) => e.data === d).sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''))) {
    out.push({ cor: CORES[e.tipo] ?? CORES.Outro, texto: e.titulo + (e.hora ? ` · ${e.hora.slice(0, 5)}` : ''), evento: e })
  }
  for (const f of p.festas ?? []) if (f.data === d) out.push({ cor: CORES.festa, texto: `🎉 ${f.nome}${f.hora ? ` · ${f.hora.slice(0, 5)}` : ''}` })
  for (const f of p.filhos.filter((f) => ativo(f, d))) {
    if (f.nasc?.slice(5, 10) === md) out.push({ cor: CORES.aniversario, texto: `Aniversário de ${f.nome} (${+d.slice(0, 4) - +f.nasc.slice(0, 4)} anos)` })
    if (f.feitura?.slice(5, 10) === md && d > f.feitura) {
      const n = +d.slice(0, 4) - +f.feitura.slice(0, 4)
      out.push({ cor: CORES.santo, texto: `${n} ${n === 1 ? 'ano' : 'anos'} de santo de ${f.nome}${OBR.includes(n) ? ` — obrigação de ${n} ${n === 1 ? 'ano' : 'anos'}` : ''}` })
    }
  }
  for (const b of p.buzios ?? []) if (b.data === d) out.push({ cor: CORES.buzios, texto: b.texto })
  const mes = d.slice(0, 7)
  const ultimo = +fimDoMes(mes).slice(8, 10)
  for (const c of p.contas ?? []) {
    if (!contaValeNoMes(c, mes) || Math.min(c.dia, ultimo) !== +d.slice(8, 10)) continue
    if (p.lancamentos && contaPaga(p.lancamentos, c.id, mes)) continue
    out.push({ cor: CORES.conta, texto: `Vence: ${c.descricao}` })
  }
  return out
}

/** Texto da agenda do mês para o WhatsApp (sem contas a pagar). */
export function textoAgendaMes(mes: string, p: { eventos: Evento[]; filhos: Filho[]; festas?: { data: string; hora: string | null; nome: string }[] }) {
  const linhas: string[] = []
  const ultimo = +fimDoMes(mes).slice(8, 10)
  for (let dia = 1; dia <= ultimo; dia++) {
    const d = `${mes}-${String(dia).padStart(2, '0')}`
    for (const it of itensDoDia(d, p)) linhas.push(`• ${ddmm(d)} — ${it.texto}`)
  }
  return `*Ilé Odò Àlasán Àse Ògòdó*\nAgenda de ${nomeMes(mes)}\n\n${linhas.join('\n') || 'Sem compromissos.'}\n\nAxé!`
}

// ---------- consultas e gravações ----------

export function useEventos() {
  return useQuery({
    queryKey: ['eventos'],
    queryFn: async () => {
      const { data, error } = await supabase.from('eventos').select('*').order('data')
      if (error) throw error
      return data as Evento[]
    },
  })
}

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

export function useSalvarEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, dados }: { id?: string; dados: Valores }) =>
      ok(id ? await supabase.from('eventos').update(dados).eq('id', id) : await supabase.from('eventos').insert(dados)),
    meta: { aviso: 'Compromisso salvo' },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['eventos'] }),
  })
}

export function useExcluirEvento() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => ok(await supabase.from('eventos').delete().eq('id', id)),
    meta: { aviso: 'Compromisso excluído' },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['eventos'] }),
  })
}
