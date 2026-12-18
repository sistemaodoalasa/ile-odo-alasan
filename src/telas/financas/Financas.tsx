import { useState } from 'react'
import { addMes, mesAtual, nomeMes } from '../../lib/datas'
import { Botao } from '../../componentes/ui'
import Mensalidades from './Mensalidades'
import Caixa from './Caixa'
import ContasFixas from './ContasFixas'
import Relatorio from './Relatorio'

const ABAS = [
  ['mensalidades', 'Mensalidades'],
  ['caixa', 'Caixa'],
  ['fixas', 'Contas fixas'],
  ['relatorio', 'Prestação de contas'],
] as const
type Aba = (typeof ABAS)[number][0]

export default function Financas() {
  const [aba, setAba] = useState<Aba>('mensalidades')
  const [mes, setMes] = useState(mesAtual())

  return (
    <>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {ABAS.map(([k, rotulo]) => (
          <Botao key={k} variante={aba === k ? 'cheio' : 'leve'} className="min-h-9 shrink-0 py-1.5 text-sm" onClick={() => setAba(k)}>
            {rotulo}
          </Botao>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <Botao variante="leve" className="min-h-9 py-1 text-sm" aria-label="Mês anterior" onClick={() => setMes(addMes(mes, -1))}>‹</Botao>
        <button className="font-titulo text-[19px] font-bold text-marrom" onClick={() => setMes(mesAtual())} title="Voltar ao mês atual">
          {nomeMes(mes)}
        </button>
        <Botao variante="leve" className="min-h-9 py-1 text-sm" aria-label="Próximo mês" onClick={() => setMes(addMes(mes, 1))}>›</Botao>
      </div>

      {aba === 'mensalidades' && <Mensalidades mes={mes} />}
      {aba === 'caixa' && <Caixa mes={mes} />}
      {aba === 'fixas' && <ContasFixas mes={mes} />}
      {aba === 'relatorio' && <Relatorio mes={mes} />}
    </>
  )
}
