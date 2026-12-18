import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Botao, Campo, Card } from '../componentes/ui'
import Cabecalho from '../componentes/Cabecalho'

// Login por e-mail. Aceita os dois jeitos:
// - link: funciona com o modelo padrão do Supabase (sem SMTP próprio);
// - código: funciona quando o modelo de e-mail traz {{ .Token }}. É o melhor no iPhone,
//   onde o link abre no Safari e não no app instalado.
export default function Login() {
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function pedirCodigo(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin },
    })
    setEnviando(false)
    if (error) setErro('Não deu para enviar o código. Confira se a Iyá já liberou este e-mail.')
    else setEtapa('codigo')
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: codigo.trim(), type: 'email' })
    setEnviando(false)
    if (error) setErro('Código inválido ou vencido. Peça um novo.')
  }

  return (
    <>
      <Cabecalho />
      <main className="mx-auto max-w-[640px] px-3">
        <Card>
          {etapa === 'email' ? (
            <form onSubmit={pedirCodigo}>
              <Campo rotulo="Seu e-mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Botao type="submit" disabled={enviando} className="w-full">
                {enviando ? 'Enviando…' : 'Receber código'}
              </Botao>
            </form>
          ) : (
            <form onSubmit={confirmar}>
              <p className="mt-0 text-sm text-suave">
                Enviamos um e-mail para {email}. Abra o link do e-mail neste aparelho ou, se ele trouxer um código, digite abaixo.
              </p>
              <Campo
                rotulo="Código"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={10}
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
              />
              <Botao type="submit" disabled={enviando} className="w-full">
                {enviando ? 'Entrando…' : 'Entrar'}
              </Botao>
              <Botao type="button" variante="leve" className="mt-2 w-full" onClick={() => setEtapa('email')}>
                Usar outro e-mail
              </Botao>
            </form>
          )}
          {erro && <p className="mb-0 text-sm text-erro">{erro}</p>}
        </Card>
      </main>
    </>
  )
}
