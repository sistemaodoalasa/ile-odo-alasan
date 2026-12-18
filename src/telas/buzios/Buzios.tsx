import { useState } from 'react'
import { Botao } from '../../componentes/ui'
import Arquivo from './Arquivo'
import Clientes from './Clientes'
import Jogos from './Jogos'

const ABAS = [
  ['jogos', 'Jogos'],
  ['arquivo', 'Arquivo A–Z'],
  ['clientes', 'Clientes'],
] as const

export default function Buzios() {
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('jogos')
  return (
    <>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {ABAS.map(([k, rotulo]) => (
          <Botao key={k} variante={aba === k ? 'cheio' : 'leve'} className="min-h-9 shrink-0 py-1.5 text-sm" onClick={() => setAba(k)}>
            {rotulo}
          </Botao>
        ))}
      </div>
      {aba === 'jogos' && <Jogos />}
      {aba === 'arquivo' && <Arquivo />}
      {aba === 'clientes' && <Clientes />}
    </>
  )
}
