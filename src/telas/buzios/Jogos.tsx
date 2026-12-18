import { useState } from 'react'
import { hoje, mesAtual, MESES } from '../../lib/datas'
import { reais } from '../../lib/financas'
import { useFilhos } from '../../lib/filhos'
import { pessoaDoJogo, useClientes, useJogos, type Jogo } from '../../lib/buzios'
import { Botao, Card, Titulo } from '../../componentes/ui'
import FichaJogo from './FichaJogo'
import FormJogo from './FormJogo'
import ListaJogos from './ListaJogos'

export type Pasta = 'todos' | 'cliente' | 'filho'

export function FiltroPasta({ pasta, setPasta, contar }: { pasta: Pasta; setPasta: (p: Pasta) => void; contar?: (p: Pasta) => number }) {
  const opcoes: [Pasta, string][] = [['todos', 'Todos'], ['cliente', 'Clientes'], ['filho', 'Filhos de santo']]
  return (
    <div className="my-2 flex flex-wrap items-center gap-1.5">
      <span className="text-sm text-suave">Pasta:</span>
      {opcoes.map(([k, rotulo]) => (
        <Botao key={k} variante={pasta === k ? 'cheio' : 'leve'} className="min-h-8 px-2.5 py-1 text-sm" onClick={() => setPasta(k)}>
          {rotulo}{contar ? ` (${contar(k)})` : ''}
        </Botao>
      ))}
    </div>
  )
}

export const naPasta = (j: Jogo, p: Pasta) => p === 'todos' || (p === 'filho' ? !!j.filho_id : !!j.cliente_id)

export default function Jogos() {
  const { data: jogos = [], isLoading } = useJogos()
  const { data: clientes = [] } = useClientes()
  const { data: filhos = [] } = useFilhos()
  const [pasta, setPasta] = useState<Pasta>('todos')
  const [form, setForm] = useState<'marcar' | 'agora' | null>(null)
  const [fichaId, setFichaId] = useState<string | null>(null)

  if (isLoading) return <Card className="text-suave">Carregando…</Card>

  const t = hoje()
  const mes = mesAtual()
  const js = jogos.filter((j) => naPasta(j, pasta))
  const doMes = js.filter((j) => j.data?.slice(0, 7) === mes && j.situacao === 'Realizado')
  const recebido = js.filter((j) => j.pago && j.data?.slice(0, 7) === mes).reduce((s, j) => s + Number(j.valor), 0)
  const aReceber = js.filter((j) => j.situacao === 'Realizado' && !j.pago).reduce((s, j) => s + Number(j.valor), 0)

  const porData = (a: Jogo, b: Jogo) => `${a.data}${a.hora ?? ''}`.localeCompare(`${b.data}${b.hora ?? ''}`)
  const proximos = js.filter((j) => j.situacao === 'Marcado' && j.data && j.data >= t).sort(porData)
  const fila = js.filter((j) => j.situacao === 'Na fila').sort((a, b) => a.criado_em.localeCompare(b.criado_em))
  const pendentes = js.filter((j) => (j.situacao === 'Marcado' && j.data && j.data < t) || (j.situacao === 'Realizado' && !j.pago && Number(j.valor) > 0))
  const feitos = js.filter((j) => j.situacao === 'Realizado' && !(Number(j.valor) > 0 && !j.pago)).sort((a, b) => porData(b, a)).slice(0, 30)
  const fichaJogo = fichaId ? jogos.find((j) => j.id === fichaId) : undefined

  return (
    <>
      <FiltroPasta pasta={pasta} setPasta={setPasta} contar={(p) => jogos.filter((j) => naPasta(j, p)).length} />

      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Jogos em {MESES[+mes.slice(5) - 1].toLowerCase()}</div>
            <div className="font-titulo text-2xl font-bold">{doMes.length}</div>
          </div>
          <div>
            <div className="text-sm text-suave">Recebido no mês</div>
            <div className="font-titulo text-2xl font-bold text-ok">{reais(recebido)}</div>
          </div>
        </div>
        {aReceber > 0 && <div className="mt-1 text-sm text-suave">A receber: <b className="text-erro">{reais(aReceber)}</b></div>}
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Botao edita onClick={() => setForm('agora')}>+ Ficha de jogo agora</Botao>
          <Botao edita variante="leve" onClick={() => setForm('marcar')}>Marcar para depois</Botao>
        </div>
      </Card>

      <Titulo>Próximos jogos</Titulo>
      {proximos.length ? <ListaJogos jogos={proximos} /> : <Card className="text-center text-suave">Nenhum jogo marcado.</Card>}

      {fila.length > 0 && (
        <>
          <Titulo>Fila de espera <span className="text-suave">({fila.length})</span></Titulo>
          <p className="-mt-1 mb-1 text-sm text-suave">Por ordem de chegada. Toque para marcar uma data.</p>
          <ListaJogos jogos={fila} />
        </>
      )}

      {pendentes.length > 0 && (
        <>
          <Titulo>Pendências</Titulo>
          <p className="-mt-1 mb-1 text-sm text-suave">Jogos que passaram sem ser marcados como realizados, ou que ainda não foram pagos.</p>
          <ListaJogos jogos={pendentes} />
        </>
      )}

      {feitos.length > 0 && (
        <>
          <Titulo>Jogos feitos</Titulo>
          <ListaJogos jogos={feitos} />
        </>
      )}

      {form && (
        <FormJogo
          inicial={{ pasta: pasta === 'filho' ? 'Filho de santo' : 'Cliente', situacao: form === 'agora' ? 'Realizado' : 'Marcado' }}
          aposSalvar={(id) => form === 'agora' && setFichaId(id)}
          onFechar={() => setForm(null)}
        />
      )}
      {fichaJogo && (
        <FichaJogo
          jogo={{ ...fichaJogo, nasc: fichaJogo.nasc ?? pessoaDoJogo(fichaJogo, clientes, filhos).nasc }}
          nome={pessoaDoJogo(fichaJogo, clientes, filhos).nome}
          onFechar={() => setFichaId(null)}
        />
      )}
    </>
  )
}
