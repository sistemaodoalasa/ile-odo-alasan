import { useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './lib/auth'
import Cabecalho from './componentes/Cabecalho'
import NavInferior, { ABAS, type Aba } from './componentes/NavInferior'
import NavLateral from './componentes/NavLateral'
import { Botao, Card } from './componentes/ui'
import Login from './telas/Login'
import Inicio from './telas/Inicio'
import Configuracoes from './telas/Configuracoes'
import Filhos from './telas/Filhos'
import Financas from './telas/financas/Financas'
import Agenda from './telas/Agenda'
import Buzios from './telas/buzios/Buzios'
import Festas from './telas/festas/Festas'
import Estoque from './telas/estoque/Estoque'

function abaInicial(): Aba {
  const h = location.hash.slice(1)
  return h === 'config' || ABAS.some((a) => a.id === h) ? (h as Aba) : 'inicio'
}

export default function App() {
  const { sessao, perfil, carregando, sair } = useAuth()
  const [aba, setAba] = useState<Aba>(abaInicial)

  useEffect(() => {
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

  // Membro (filho) vê só o mural, que chega em breve.
  if (perfil.papel === 'membro')
    return (
      <Centro>
        O mural da casa chega em breve. Axé!
        <Botao variante="leve" className="mt-3" onClick={sair}>Sair</Botao>
      </Centro>
    )

  const ehIya = perfil.papel === 'iya'

  return (
    <div className="pb-[calc(78px+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-60">
      <NavLateral aba={aba} onTroca={setAba} ehIya={ehIya} onSair={sair} />
      <Cabecalho escondeNoPc onConfig={ehIya ? () => setAba('config') : undefined} />
      <main className="mx-auto max-w-[640px] px-3 lg:max-w-[1120px] lg:px-8 lg:pt-4">
        {aba === 'inicio' && <Inicio irPara={setAba} />}
        {aba === 'config' && ehIya && <Configuracoes />}
        {aba === 'filhos' && <Filhos />}
        {aba === 'financas' && <Financas />}
        {aba === 'agenda' && <Agenda />}
        {aba === 'buzios' && <Buzios />}
        {aba === 'festas' && <Festas />}
        {aba === 'estoque' && <Estoque />}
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
