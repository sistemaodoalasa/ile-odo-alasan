import { createContext, useContext } from 'react'
import type { Perfil } from './supabase'

export type Modulo = 'filhos' | 'agenda' | 'festas' | 'financas' | 'buzios' | 'estoque'
export type Nivel = 'nenhum' | 'ver' | 'editar'
export type Permissoes = Partial<Record<Modulo, Nivel>> & { total?: boolean }

export const MODULOS: { id: Modulo; rotulo: string }[] = [
  { id: 'filhos', rotulo: 'Filhos' },
  { id: 'agenda', rotulo: 'Agenda' },
  { id: 'festas', rotulo: 'Festas' },
  { id: 'financas', rotulo: 'Finanças' },
  { id: 'buzios', rotulo: 'Búzios' },
  { id: 'estoque', rotulo: 'Estoque' },
]

export const NOME_NIVEL: Record<Nivel, string> = { nenhum: 'Não vê', ver: 'Só vê', editar: 'Edita' }

/** Acesso total: a Iyá, ou quem recebeu "total". */
export const ehGestor = (p: Perfil | null) => !!p && (p.papel === 'iya' || !!p.permissoes?.total)

/** Mesma regra da função pode() do banco. */
export function pode(p: Perfil | null, modulo: Modulo, nivel: 'ver' | 'editar' = 'ver') {
  if (!p) return false
  if (ehGestor(p)) return true
  const n = p.permissoes?.[modulo]
  return nivel === 'ver' ? n === 'ver' || n === 'editar' : n === 'editar'
}

/** Resumo curto das permissões, para a lista de usuários. */
export function resumoPermissoes(p: Perfil) {
  if (p.papel === 'iya') return 'Iyá — acesso total'
  if (p.permissoes?.total) return 'Acesso total'
  const partes = MODULOS.filter((m) => pode(p, m.id)).map((m) => `${m.rotulo}${pode(p, m.id, 'editar') ? '' : ' (só vê)'}`)
  return partes.length ? partes.join(', ') : 'Sem acesso a nenhum módulo'
}

/** Diz às telas se o módulo aberto pode ser editado. Fora de um módulo, pode. */
export const EdicaoCtx = createContext(true)
export const useEdita = () => useContext(EdicaoCtx)
