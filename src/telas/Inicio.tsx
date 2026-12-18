import { useAuth } from '../lib/auth'
import { reais, useParametros } from '../lib/config'
import { Botao, Card, Titulo } from '../componentes/ui'

const NOME_PAPEL = { iya: 'Iyá (dona da casa)', admin: 'Administrador(a)', membro: 'Membro' }

export default function Inicio() {
  const { perfil, sair } = useAuth()
  const { data: p, isLoading, error } = useParametros()

  return (
    <>
      <Titulo>Axé{perfil?.nome ? `, ${perfil.nome.split(' ')[0]}` : ''}!</Titulo>
      <Card>
        <div className="text-sm text-suave">Você entrou como</div>
        <div className="font-bold">{perfil && NOME_PAPEL[perfil.papel]}</div>
        <div className="text-sm text-suave">{perfil?.email}</div>
      </Card>

      <Titulo>Valores da casa</Titulo>
      <Card>
        {isLoading && <span className="text-suave">Carregando…</span>}
        {error && <span className="text-erro">Não foi possível ler as configurações.</span>}
        {p && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-sm text-suave">Mensalidade mínima</div>
              <div className="font-titulo text-2xl font-bold">{reais(p.financas.mensalidade_minima)}</div>
            </div>
            <div>
              <div className="text-sm text-suave">Consulta de búzios</div>
              <div className="font-titulo text-2xl font-bold">{reais(p.buzios.valor_consulta)}</div>
            </div>
          </div>
        )}
      </Card>

      <Botao variante="leve" className="mt-4" onClick={sair}>
        Sair
      </Botao>
    </>
  )
}
