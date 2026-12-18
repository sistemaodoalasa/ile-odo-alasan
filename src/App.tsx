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
import { EdicaoCtx, ehGestor, pode, type Modulo } from './lib/permissoes'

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

  const gestor = ehGestor(perfil)
  const abas = ABAS.filter((a) => a.id === 'inicio' || pode(perfil, a.id as Modulo))

  // Sem nenhum módulo liberado (ex.: filho comum): só o mural, que chega em breve.
  if (!gestor && abas.length === 1)
    return (
      <Centro>
        Seu acesso ainda não tem módulos liberados. Fale com a Iyá. Axé!
        <Botao variante="leve" className="mt-3" onClick={sair}>Sair</Botao>
      </Centro>
    )

  // Aba sem permissão (ex.: link antigo) volta para o Início.
  const atual: Aba = aba === 'config' ? (gestor ? 'config' : 'inicio') : abas.some((a) => a.id === aba) ? aba : 'inicio'
  const edita = atual === 'inicio' || atual === 'config' ? true : pode(perfil, atual as Modulo, 'editar')

  return (
    <div className="pb-[calc(78px+env(safe-area-inset-bottom))] lg:pb-10 lg:pl-60">
      <NavLateral aba={atual} onTroca={setAba} ehIya={gestor} onSair={sair} abas={abas} />
      <Cabecalho escondeNoPc onConfig={gestor ? () => setAba('config') : undefined} />
      <main className="mx-auto max-w-[640px] px-3 lg:max-w-[1120px] lg:px-8 lg:pt-4">
        <EdicaoCtx.Provider value={edita}>
          {!edita && (
            <div className="mt-3 rounded-[10px] bg-borda px-3 py-2 text-sm">Você pode ver este módulo, mas não alterar.</div>
          )}
          {atual === 'inicio' && <Inicio irPara={setAba} />}
          {atual === 'config' && <Configuracoes />}
          {atual === 'filhos' && <Filhos />}
          {atual === 'financas' && <Financas />}
          {atual === 'agenda' && <Agenda />}
          {atual === 'buzios' && <Buzios />}
          {atual === 'festas' && <Festas />}
          {atual === 'estoque' && <Estoque />}
        </EdicaoCtx.Provider>
      </main>
      <NavInferior aba={atual} onTroca={setAba} abas={abas} />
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
