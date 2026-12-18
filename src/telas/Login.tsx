import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Botao, Campo, Card } from '../componentes/ui'
import Cabecalho from '../componentes/Cabecalho'

// Login com e-mail e senha. As contas são criadas pela equipe no painel do Supabase.
// O aparelho fica lembrado: só pede senha de novo depois de "Sair".
export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [entrando, setEntrando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEntrando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha })
    setEntrando(false)
    if (error) setErro('E-mail ou senha incorretos. Se esqueceu a senha, fale com a Iyá ou com quem cuida do sistema.')
  }

  return (
    <>
      <Cabecalho />
      <main className="mx-auto max-w-[640px] px-3">
        <Card>
          <form onSubmit={entrar}>
            <Campo rotulo="E-mail" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Campo
              rotulo="Senha"
              type={ver ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
            <label className="mb-3 flex items-center gap-2 text-sm text-suave">
              <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar senha
            </label>
            <Botao type="submit" disabled={entrando} className="w-full">
              {entrando ? 'Entrando…' : 'Entrar'}
            </Botao>
          </form>
          {erro && <p className="mb-0 text-sm text-erro">{erro}</p>}
        </Card>
      </main>
    </>
  )
}
