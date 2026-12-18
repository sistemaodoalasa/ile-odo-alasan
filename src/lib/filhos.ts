import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Campo, Valores } from './campos'
import { OBRIGACOES, dataObrigacao, hoje } from './datas'

export type Filho = {
  id: string
  nome: string
  nasc: string | null
  tel: string | null
  endereco: string | null
  contato_emergencia: string | null
  cargo: string | null
  orunko: string | null
  orixa: string | null
  qualidade: string | null
  junto: string | null
  odu: string | null
  odu_feitura: string | null
  feitura: string | null
  iniciador: string | null
  ojubona: string | null
  barco: string | null
  posicao_barco: string | null
  entrada: string | null
  casa_origem: string | null
  trouxe_ibas: boolean
  ibas: string[]
  ibas_obs: string | null
  saida: string | null
  obs: string | null
  extras: Record<string, unknown>
}

export type Registro = { id: string; filho_id: string; tipo: string; data: string; detalhes: string | null }

export const ORIXAS = ['Exu', 'Ogum', 'Oxóssi', 'Ossain', 'Omolu / Obaluaê', 'Oxumaré', 'Nanã', 'Xangô', 'Iansã / Oyá', 'Oxum', 'Logun Edé', 'Obá', 'Ewá', 'Iemanjá', 'Oxaguiã', 'Oxalufã']
export const IBAS = [...ORIXAS, 'Ori', 'Egun']
export const POSICOES_BARCO = ['Dofono', 'Dofonitinho', 'Fomo', 'Fomotinho', 'Gamo', 'Gamotinho', 'Vimo', 'Vimotinho', 'Domo', 'Domotinho', 'Dofona', 'Dofonitinha', 'Fomotinha', 'Gamotinha', 'Vimotinha', 'Domotinha']
export const ODUS = ['1 — Okanran', '2 — Ejiokô', '3 — Etaogundá', '4 — Irosun', '5 — Oxé', '6 — Obará', '7 — Odi', '8 — Ejionilê', '9 — Ossá', '10 — Ofun', '11 — Owarin', '12 — Ejilaxeborá', '13 — Ejiologbon', '14 — Iká', '15 — Obeogundá', '16 — Alafia']

export const PREFIXO_EXTRA = 'x_'

/** Campos da ficha. Os extras do painel entram no fim, com chave x_<nome>. */
export function camposFilho(cargos: string[], extras: { nome: string; tipo: string }[] = []): Campo[] {
  const base: Campo[] = [
    { k: 'nome', rotulo: 'Nome civil', obrigatorio: true, secao: 'Dados pessoais', exemplo: 'Maria da Silva' },
    { k: 'nasc', rotulo: 'Nascimento', tipo: 'data', apelidos: ['data de nascimento'], exemplo: '25/07/1990' },
    { k: 'tel', rotulo: 'WhatsApp', tipo: 'tel', apelidos: ['telefone', 'celular'], exemplo: '48 99999-9999' },
    { k: 'endereco', rotulo: 'Endereço' },
    { k: 'contato_emergencia', rotulo: 'Contato de emergência', dica: 'Nome e telefone' },
    { k: 'cargo', rotulo: 'Cargo', tipo: 'lista', opcoes: cargos, secao: 'Vida de santo', exemplo: 'Iaô' },
    { k: 'orunko', rotulo: 'Orúnkọ (nome de santo)', apelidos: ['orunko', 'nome de santo'] },
    { k: 'orixa', rotulo: 'Orixá de cabeça', tipo: 'lista', opcoes: ORIXAS, apelidos: ['orixa'], exemplo: 'Oxum' },
    { k: 'qualidade', rotulo: 'Qualidade do orixá', apelidos: ['qualidade'] },
    { k: 'junto', rotulo: 'Juntó', tipo: 'lista', opcoes: ORIXAS },
    { k: 'odu', rotulo: 'Odú de nascimento', tipo: 'lista', opcoes: ODUS, apelidos: ['odu'] },
    { k: 'odu_feitura', rotulo: 'Odú da feitura', tipo: 'lista', opcoes: ODUS },
    { k: 'feitura', rotulo: 'Data da feitura', tipo: 'data', apelidos: ['feitura', 'iniciacao', 'data da iniciacao'], exemplo: '10/03/2015' },
    { k: 'iniciador', rotulo: 'Iniciado(a) por' },
    { k: 'ojubona', rotulo: 'Ojubonã' },
    { k: 'barco', rotulo: 'Barco', dica: 'Ex.: barco de 2015, com 3 iaôs' },
    { k: 'posicao_barco', rotulo: 'Posição no barco', tipo: 'lista', opcoes: POSICOES_BARCO },
    { k: 'entrada', rotulo: 'Entrada nesta casa', tipo: 'data', apelidos: ['entrada'] },
    { k: 'casa_origem', rotulo: 'Casa de origem', dica: 'Se veio de outra casa' },
    { k: 'trouxe_ibas', rotulo: 'Trouxe ibás de outra casa', tipo: 'sim', secao: 'Ibás' },
    { k: 'ibas', rotulo: 'Ibás', tipo: 'multi', opcoes: IBAS, dica: 'Na planilha, separe por vírgula', exemplo: 'Oxum, Ori' },
    { k: 'ibas_obs', rotulo: 'Observações dos ibás', tipo: 'area' },
    { k: 'saida', rotulo: 'Saída da casa', tipo: 'data', secao: 'Outros', dica: 'Só se saiu' },
    { k: 'obs', rotulo: 'Observações', tipo: 'area' },
  ]
  const ext: Campo[] = extras.map((e, i) => ({
    k: PREFIXO_EXTRA + e.nome,
    rotulo: e.nome,
    tipo: (['texto', 'data', 'numero', 'sim', 'area'].includes(e.tipo) ? e.tipo : 'texto') as Campo['tipo'],
    secao: i === 0 ? 'Campos extras' : undefined,
  }))
  return [...base, ...ext]
}

/** Separa os campos extras (x_...) para a coluna jsonb. */
export function paraBanco(v: Valores, extrasAntigos: Record<string, unknown> = {}) {
  const linha: Valores = {}
  const extras: Record<string, unknown> = { ...extrasAntigos }
  for (const [k, x] of Object.entries(v)) {
    if (k.startsWith(PREFIXO_EXTRA)) extras[k.slice(PREFIXO_EXTRA.length)] = x
    else linha[k] = x
  }
  return { ...linha, extras }
}

export function paraFormulario(f: Filho): Valores {
  const v: Valores = { ...f }
  for (const [k, x] of Object.entries(f.extras ?? {})) v[PREFIXO_EXTRA + k] = x
  return v
}

export const ativo = (f: Filho, ref = hoje()) => !f.saida || f.saida > ref

export type Obrigacao = { anos: number; data: string; paga: string | null; atrasada: boolean }

export function obrigacoesDe(f: Filho, pagas: Map<number, string> | undefined): Obrigacao[] {
  if (!f.feitura) return []
  const t = hoje()
  return OBRIGACOES.map((anos) => {
    const data = dataObrigacao(f.feitura!, anos)
    const paga = pagas?.get(anos) ?? null
    return { anos, data, paga, atrasada: !paga && data < t }
  })
}

export const proximaObrigacao = (obs: Obrigacao[]) => obs.find((o) => !o.paga) ?? null

// ---------- consultas ----------

export function useFilhos() {
  return useQuery({
    queryKey: ['filhos'],
    queryFn: async () => {
      const { data, error } = await supabase.from('filhos').select('*').order('nome')
      if (error) throw error
      return data as Filho[]
    },
  })
}

export function useObrigacoesPagas() {
  return useQuery({
    queryKey: ['obrigacoes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('obrigacoes_pagas').select('filho_id, anos, data_pagamento')
      if (error) throw error
      const m = new Map<string, Map<number, string>>()
      for (const r of data as { filho_id: string; anos: number; data_pagamento: string }[]) {
        if (!m.has(r.filho_id)) m.set(r.filho_id, new Map())
        m.get(r.filho_id)!.set(r.anos, r.data_pagamento)
      }
      return m
    },
  })
}

export function useRegistros(filhoId: string) {
  return useQuery({
    queryKey: ['registros', filhoId],
    queryFn: async () => {
      const { data, error } = await supabase.from('registros').select('*').eq('filho_id', filhoId).order('data', { ascending: false })
      if (error) throw error
      return data as Registro[]
    },
  })
}

export function useEwos(filhoId: string, ativoParaIya: boolean) {
  return useQuery({
    queryKey: ['ewos', filhoId],
    enabled: ativoParaIya,
    queryFn: async () => {
      const { data, error } = await supabase.from('filhos_privado').select('ewos').eq('filho_id', filhoId).maybeSingle()
      if (error) throw error
      return (data?.ewos as string | undefined) ?? ''
    },
  })
}

// ---------- gravações ----------

function useMudar<T>(fn: (x: T) => Promise<void>, chaves: string[][], aviso: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { aviso },
    onSuccess: () => chaves.forEach((k) => qc.invalidateQueries({ queryKey: k })),
  })
}

const ok = ({ error }: { error: unknown }) => {
  if (error) throw error
}

export const useSalvarFilho = () =>
  useMudar(async ({ id, dados }: { id?: string; dados: Valores }) => {
    ok(id ? await supabase.from('filhos').update(dados).eq('id', id) : await supabase.from('filhos').insert(dados))
  }, [['filhos']], 'Ficha salva')

export const useExcluirFilho = () =>
  useMudar(async (id: string) => ok(await supabase.from('filhos').delete().eq('id', id)), [['filhos'], ['obrigacoes']], 'Filho(a) excluído(a)')

export const useImportarFilhos = () =>
  useMudar(async (linhas: Valores[]) => ok(await supabase.from('filhos').insert(linhas.map((v) => paraBanco(v)))), [['filhos']], 'Importação concluída')

export const useSalvarRegistro = () =>
  useMudar(async ({ id, dados }: { id?: string; dados: Valores }) => {
    ok(id ? await supabase.from('registros').update(dados).eq('id', id) : await supabase.from('registros').insert(dados))
  }, [['registros']], 'Registro salvo')

export const useExcluirRegistro = () =>
  useMudar(async (id: string) => ok(await supabase.from('registros').delete().eq('id', id)), [['registros']], 'Registro excluído')

export const useAlternarObrigacao = () =>
  useMudar(async ({ filho_id, anos, paga }: { filho_id: string; anos: number; paga: boolean }) => {
    ok(
      paga
        ? await supabase.from('obrigacoes_pagas').delete().eq('filho_id', filho_id).eq('anos', anos)
        : await supabase.from('obrigacoes_pagas').insert({ filho_id, anos, data_pagamento: hoje() }),
    )
  }, [['obrigacoes']], 'Obrigação atualizada')

export const useSalvarEwos = () =>
  useMudar(async ({ filho_id, ewos }: { filho_id: string; ewos: string }) => {
    ok(await supabase.from('filhos_privado').upsert({ filho_id, ewos }))
  }, [['ewos']], 'Ewós salvos')

export const linkWhats = (tel: string | null, msg: string) => {
  let d = String(tel ?? '').replace(/\D/g, '')
  if (!d) return ''
  if (d.length <= 11) d = '55' + d
  return `https://wa.me/${d}?text=${encodeURIComponent(msg)}`
}
