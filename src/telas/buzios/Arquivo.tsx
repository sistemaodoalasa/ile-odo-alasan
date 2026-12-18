import { useState } from 'react'
import { br } from '../../lib/datas'
import { useFilhos } from '../../lib/filhos'
import { letra, useClientes, useJogos } from '../../lib/buzios'
import { Botao, Card, Pill, Titulo } from '../../componentes/ui'
import FichaFilho from '../FichaFilho'
import { FichaCliente } from './Clientes'
import { FiltroPasta, type Pasta } from './Jogos'

const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('')

type Pasta2 = { tipo: 'cliente' | 'filho'; id: string; nome: string; n: number; ultimo?: string }

/** Arquivo A–Z de todos que já jogaram búzios na casa. */
export default function Arquivo() {
  const { data: clientes = [] } = useClientes()
  const { data: filhos = [] } = useFilhos()
  const { data: jogos = [] } = useJogos()
  const [pasta, setPasta] = useState<Pasta>('todos')
  const [l, setL] = useState('')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<{ tipo: 'cliente' | 'filho'; id: string } | null>(null)

  if (aberto?.tipo === 'cliente') return <FichaCliente id={aberto.id} onVoltar={() => setAberto(null)} />
  if (aberto?.tipo === 'filho') return <FichaFilho id={aberto.id} onVoltar={() => setAberto(null)} />

  const ultimo = (lista: { data: string | null }[]) => lista.map((j) => j.data ?? '').sort().pop() || undefined
  const todas: Pasta2[] = [
    ...(pasta !== 'filho'
      ? clientes.map((c) => {
          const js = jogos.filter((j) => j.cliente_id === c.id)
          return { tipo: 'cliente' as const, id: c.id, nome: c.nome, n: js.length, ultimo: ultimo(js) }
        })
      : []),
    ...(pasta !== 'cliente'
      ? filhos
          .map((f) => {
            const js = jogos.filter((j) => j.filho_id === f.id)
            return { tipo: 'filho' as const, id: f.id, nome: f.nome, n: js.length, ultimo: ultimo(js) }
          })
          .filter((x) => x.n > 0)
      : []),
  ].sort((a, b) => a.nome.localeCompare(b.nome, 'pt'))

  const contagem = new Map<string, number>()
  for (const x of todas) contagem.set(letra(x.nome), (contagem.get(letra(x.nome)) ?? 0) + 1)
  const q = busca.trim().toLowerCase()
  const lista = q ? todas.filter((x) => x.nome.toLowerCase().includes(q)) : l ? todas.filter((x) => letra(x.nome) === l) : []

  return (
    <>
      <FiltroPasta pasta={pasta} setPasta={setPasta} />
      <input
        type="search"
        placeholder="Buscar nome no arquivo"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="my-1 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base"
      />
      {!q && (
        <Card>
          <div className="grid grid-cols-6 gap-1.5">
            {LETRAS.filter((x) => x !== '#' || contagem.get('#')).map((x) => {
              const n = contagem.get(x) ?? 0
              return (
                <Botao
                  key={x}
                  variante={l === x ? 'cheio' : 'leve'}
                  className={`min-h-[54px] flex-col gap-0 px-0 py-1.5 font-titulo text-lg ${n ? '' : 'opacity-35'}`}
                  onClick={() => setL(l === x ? '' : x)}
                >
                  {x}
                  <small className="font-corpo text-[11px] font-semibold">{n}</small>
                </Botao>
              )
            })}
          </div>
        </Card>
      )}

      {q || l ? (
        <>
          <Titulo>{q ? 'Resultado da busca' : `Pasta ${l}`} <span className="text-suave">({lista.length})</span></Titulo>
          {lista.length ? (
            lista.map((x) => (
              <button key={x.tipo + x.id} className="block w-full text-left" onClick={() => setAberto({ tipo: x.tipo, id: x.id })}>
                <Card>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold">📁 {x.nome}</div>
                      <div className="text-sm text-suave">{x.tipo === 'filho' ? 'Filho de santo' : 'Cliente'}{x.ultimo ? ` · último jogo ${br(x.ultimo)}` : ''}</div>
                    </div>
                    <Pill>{x.n} {x.n === 1 ? 'jogo' : 'jogos'}</Pill>
                  </div>
                </Card>
              </button>
            ))
          ) : (
            <Card className="text-center text-suave">Pasta vazia.</Card>
          )}
        </>
      ) : (
        <p className="text-sm text-suave">Toque numa letra para abrir a pasta. Os filhos de santo abrem direto na ficha completa deles.</p>
      )}
    </>
  )
}
