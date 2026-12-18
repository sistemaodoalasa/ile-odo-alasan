import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_KEY

if (!url || !key) {
  throw new Error('Faltam VITE_SUPABASE_URL e VITE_SUPABASE_KEY no arquivo .env (veja o README).')
}

export const supabase = createClient(url, key)

export type Papel = 'iya' | 'admin' | 'membro'

export type Perfil = {
  id: string
  email: string
  nome: string | null
  papel: Papel
  filho_id: string | null
  permissoes: import('./permissoes').Permissoes
}
