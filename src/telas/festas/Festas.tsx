import { useMemo, useState } from 'react'
import { normalizar, type Campo, type Valores } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { br, hoje } from '../../lib/datas'
import { ORIXAS, ativo, useFilhos, type Filho } from '../../lib/filhos'
import { reais, useLancamentos } from '../../lib/financas'
import { ajodunsChegando, resumoFesta, useCriarFesta, useFestas, type Festa } from '../../lib/festas'
import Formulario from '../../componentes/Formulario'
import { Botao, Card, Grade, Pill, Titulo } from '../../componentes/ui'
import FichaFesta from './FichaFesta'

/** Campos do cadastro da festa (usados aqui e na ficha). */
export function camposFesta(tipos: string[], filhos: string[]): Campo[] {
  return [
    { k: 'tipo', rotulo: 'Tipo', tipo: 'escolha', opcoes: tipos, obrigatorio: true, dica: 'As tarefas iniciais vêm do modelo deste tipo, definido no painel.' },
    { k: 'nome', rotulo: 'Nome da festa', obrigatorio: true, dica: 'Ex.: Ajodún de 7 anos de Maria, Festa de Oxum' },
    { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
    { k: 'hora', rotulo: 'Horário', tipo: 'hora' },
    { k: 'orixa', rotulo: 'Orixá homenageado', tipo: 'lista', opcoes: ORIXAS },
    { k: 'filho_nome', rotulo: 'Filho(a) do ajodún', tipo: 'lista', opcoes: filhos, dica: 'Só se for ajodún.' },
    { k: 'contribuicao_dono', rotulo: 'Contribuição combinada com o filho do ajodún (R$)', tipo: 'numero' },
    { k: 'cota', rotulo: 'Contribuição de cada filho (R$)', tipo: 'numero', dica: 'Deixe 0 se não houver. Cada filho ativo recebe essa contribuição a pagar.' },
    { k: 'responsaveis', rotulo: 'Responsáveis pela organização' },
    { k: 'obs', rotulo: 'Observações (cardápio, ordem da festa…)', tipo: 'area' },
  ]
}

export function festaParaBanco(v: Valores, filhos: Filho[]) {
  const { filho_nome, ...resto } = v
  const f = filhos.find((x) => normalizar(x.nome) === normalizar(String(filho_nome ?? '')))
  return { ...resto, filho_id: f?.id ?? null, cota: Number(resto.cota) || 0, contribuicao_dono: Number(resto.contribuicao_dono) || 0 } as unknown as Valores & {
    nome: string; tipo: string; data: string
  }
}

export default function Festas() {
  const { data: festas = [], isLoading } = useFestas()
  const { data: filhos = [] } = useFilhos()
  const { data: ls = [] } = useLancamentos()
  const { data: p } = useParametros()
  const criar = useCriarFesta()
  const [aberto, setAberto] = useState<string | null>(null)
  const [novo, setNovo] = useState<Valores | null>(null)

  const campos = useMemo(() => camposFesta(p?.festas.tipos ?? [], filhos.filter((f) => ativo(f)).map((f) => f.nome)), [p, filhos])

  if (aberto) return <FichaFesta id={aberto} onVoltar={() => setAberto(null)} />
  if (isLoading || !p) return <Card className="mt-4 text-suave">Carregando…</Card>

  const t = hoje()
  const proximas = festas.filter((f) => f.data >= t)
  const passadas = festas.filter((f) => f.data < t).reverse().slice(0, 20)
  const chegando = ajodunsChegando(filhos, festas)

  const cartao = (f: Festa) => {
    const r = resumoFesta(f, ls)
    return (
      <button key={f.id} className="block w-full text-left" onClick={() => setAberto(f.id)}>
        <Card>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-bold">{f.nome}</div>
              <div className="text-sm text-suave">{f.tipo} · {br(f.data)}{f.hora ? ` · ${f.hora.slice(0, 5)}` : ''}</div>
            </div>
            <Pill tom={r.tarefas && r.tarefasOk === r.tarefas ? 'ok' : undefined}>{r.tarefasOk}/{r.tarefas}</Pill>
          </div>
          {r.tarefas > 0 && (
            <div className="mt-1.5 h-2 overflow-hidden rounded-md bg-borda">
              <i className="block h-full bg-cobre" style={{ width: `${Math.round((r.tarefasOk / r.tarefas) * 100)}%` }} />
            </div>
          )}
          <div className="mt-1 text-sm text-suave">Custos {reais(r.custos)} · arrecadado {reais(r.arrecadado)}</div>
        </Card>
      </button>
    )
  }

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Titulo>Ajodúns e festejos</Titulo>
        <Botao edita onClick={() => setNovo({ tipo: p.festas.tipos[1] ?? p.festas.tipos[0] })}>+ Festa</Botao>
      </div>

      {chegando.length > 0 && (
        <>
          <Titulo>Ajodúns chegando</Titulo>
          <Grade>
            {chegando.map((x) => (
              <Card key={x.filho.id + x.data}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{x.anos} {x.anos > 1 ? 'anos' : 'ano'} de santo de {x.filho.nome}</div>
                    <div className="text-sm text-suave">
                      {br(x.data)}{x.filho.orixa ? ` · ${x.filho.orixa}` : ''}
                      {[1, 3, 7, 14, 21].includes(x.anos) && <b> · obrigação de {x.anos} {x.anos > 1 ? 'anos' : 'ano'}</b>}
                    </div>
                  </div>
                  <Botao
                    edita
                    className="min-h-9 shrink-0 py-1.5 text-sm"
                    onClick={() =>
                      setNovo({ tipo: 'Ajodún', nome: `Ajodún de ${x.anos} ${x.anos > 1 ? 'anos' : 'ano'} de ${x.filho.nome}`, data: x.data, orixa: x.filho.orixa ?? '', filho_nome: x.filho.nome })
                    }
                  >
                    Planejar
                  </Botao>
                </div>
              </Card>
            ))}
          </Grade>
        </>
      )}

      <Titulo>Próximas</Titulo>
      {proximas.length ? <Grade>{proximas.map(cartao)}</Grade> : <Card className="text-center text-suave">Nenhuma festa marcada.</Card>}

      {passadas.length > 0 && (
        <>
          <Titulo>Já realizadas</Titulo>
          <Grade>{passadas.map(cartao)}</Grade>
        </>
      )}

      {novo && (
        <Formulario
          titulo="Nova festa"
          campos={campos}
          inicial={novo}
          onSalvar={(v) => criar.mutateAsync({ dados: festaParaBanco(v, filhos), par: p, filhos })}
          onFechar={() => setNovo(null)}
        />
      )}
    </>
  )
}
