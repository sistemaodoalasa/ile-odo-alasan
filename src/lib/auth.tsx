import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, type Perfil } from './supabase'

type Auth = {
  sessao: Session | null
  perfil: Perfil | null
  carregando: boolean
  sair: () => Promise<void>
}

const Ctx = createContext<Auth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      if (!data.session) setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = sessao?.user.id
  useEffect(() => {
    if (!userId) {
      setPerfil(null)
      return
    }
    setCarregando(true)
    supabase
      .from('perfis')
      .select('id, email, nome, papel, filho_id, permissoes')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        setPerfil(data as Perfil | null)
        setCarregando(false)
      })
  }, [userId])

  const sair = async () => {
    await supabase.auth.signOut()
  }

  return <Ctx.Provider value={{ sessao, perfil, carregando, sair }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth fora do AuthProvider')
  return c
}

export const ehEquipe = (p: Perfil | null) => p?.papel === 'iya' || p?.papel === 'admin'
