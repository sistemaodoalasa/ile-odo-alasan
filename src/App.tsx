import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './lib/auth'
import Cabecalho from './componentes/Cabecalho'
import NavInferior, { ABAS, type Aba } from './componentes/NavInferior'
import { Botao, Card } from './componentes/ui'
import Login from './telas/Login'
import Inicio from './telas/Inicio'
import EmBreve from './telas/EmBreve'
import Configuracoes from './telas/Configuracoes'
import Filhos from './telas/Filhos'
import Financas from './telas/financas/Financas'
import Agenda from './telas/Agenda'

const FASE: Partial<Record<Aba, number>> = { filhos: 1, agenda: 1, financas: 1, buzios: 2, estoque: 2, festas: 3 }

function abaInicial(): Aba {
  const h = location.hash.slice(1)
  return h === 'config' || ABAS.some((a) => a.id === h) ? (h as Aba) : 'inicio'
}

export default function App() {
  const { sessao, perfil, carregando, sair } = useAuth()
  const [aba, setAba] = useState<Aba>(abaInicial)

  // Depois que o login pelo link termina, volta a marcar a aba no endereço.
  useEffect(() => {
    if (sessao && /access_token/.test(location.hash)) history.replaceState(null, '', '#' + aba)
  }, [sessao, aba])

  useEffect(() => {
    // Não apagar o retorno do link de login (#access_token=…); o Supabase lê e limpa sozinho.
    if (/access_token|error_description/.test(location.hash)) return
    history.replaceState(null, '', '#' + aba)
    scrollTo(0, 0)
  }, [aba])

  if (carregando) return <p className="mt-20 text-center text-suave">Carregando…</p>
  if (!sessao) return <Login />

  if (!perfil)
    return (
      <Centro>
        Seu acesso ainda não foi liberado. Fale com a Iyá.
        <Botao variante="leve" className="mt-3" onClick={sair}>Sair</Botao>
      </Centro>
    )

  // Membro (filho) vê só o mural, que chega na fase 3.
  if (perfil.papel === 'membro')
    return (
      <Centro>
        O mural da casa chega em breve. Axé!
        <Botao variante="leve" className="mt-3" onClick={sair}>Sair</Botao>
      </Centro>
    )

  const ehIya = perfil.papel === 'iya'
  const label = ABAS.find((a) => a.id === aba)?.rotulo ?? ''

  return (
    <div className="pb-[calc(78px+env(safe-area-inset-bottom))]">
      <Cabecalho onConfig={ehIya ? () => setAba('config') : undefined} />
      <main className="mx-auto max-w-[640px] px-3">
        {aba === 'inicio' && <Inicio irPara={setAba} />}
        {aba === 'config' && ehIya && <Configuracoes />}
        {aba === 'filhos' && <Filhos />}
        {aba === 'financas' && <Financas />}
        {aba === 'agenda' && <Agenda />}
        {!['inicio', 'config', 'filhos', 'financas', 'agenda'].includes(aba) && <EmBreve titulo={label} fase={FASE[aba] ?? 1} />}
      </main>
      <NavInferior aba={aba} onTroca={setAba} />
    </div>
  )
}

function Centro({ children }: { children: ReactNode }) {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto max-w-[640px] px-3">
        <Card className="flex flex-col items-center py-6 text-center">{children}</Card>
      </main>
    </>
  )
}
