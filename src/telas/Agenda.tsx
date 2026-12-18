import { useState } from 'react'
import { CORES, LEGENDA, TIPOS_EVENTO, itensDoDia, textoAgendaMes, useEventos, useExcluirEvento, useSalvarEvento, type Evento } from '../lib/agenda'
import type { Campo } from '../lib/campos'
import { addMes, br, fimDoMes, hoje, mesAtual, nomeMes } from '../lib/datas'
import { useFilhos } from '../lib/filhos'
import { useContasFixas, useLancamentos } from '../lib/financas'
import { itensBuzios, useClientes, useJogos } from '../lib/buzios'
import { useFestas } from '../lib/festas'
import Formulario from '../componentes/Formulario'
import { Botao, Card, Titulo } from '../componentes/ui'

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const CAMPOS: Campo[] = [
  { k: 'titulo', rotulo: 'O que é', obrigatorio: true, dica: 'Ex.: Xirê de Ogum, Ebó, Reunião de filhos' },
  { k: 'tipo', rotulo: 'Tipo', tipo: 'escolha', opcoes: TIPOS_EVENTO, obrigatorio: true },
  { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
  { k: 'hora', rotulo: 'Horário', tipo: 'hora' },
  { k: 'obs', rotulo: 'Detalhes', tipo: 'area' },
]

export default function Agenda() {
  const { data: eventos = [] } = useEventos()
  const { data: filhos = [] } = useFilhos()
  const { data: contas = [] } = useContasFixas()
  const { data: lancamentos = [] } = useLancamentos()
  const { data: jogos = [] } = useJogos()
  const { data: festas = [] } = useFestas()
  const { data: clientes = [] } = useClientes()
  const salvar = useSalvarEvento()
  const excluir = useExcluirEvento()

  const [mes, setMes] = useState(mesAtual())
  const [dia, setDia] = useState(hoje())
  const [editando, setEditando] = useState<Evento | 'novo' | null>(null)

  const fontes = { eventos, filhos, contas, lancamentos, festas, buzios: itensBuzios(jogos, clientes, filhos) }
  const ano = +mes.slice(0, 4), m = +mes.slice(5, 7) - 1
  const vazios = new Date(ano, m, 1).getDay()
  const ultimo = +fimDoMes(mes).slice(8, 10)
  const t = hoje()
  const itens = itensDoDia(dia, fontes)

  function mudaMes(k: number) {
    const novo = addMes(mes, k)
    setMes(novo)
    setDia(novo === mesAtual() ? hoje() : `${novo}-01`)
  }

  return (
    <>
      <div className="lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-6">
      <div>
      <div className="mt-4 flex items-center justify-between">
        <Botao variante="leve" className="min-h-9 py-1 text-sm" aria-label="Mês anterior" onClick={() => mudaMes(-1)}>‹</Botao>
        <h2 className="m-0 font-titulo text-[19px] font-bold text-marrom">{nomeMes(mes)}</h2>
        <Botao variante="leve" className="min-h-9 py-1 text-sm" aria-label="Próximo mês" onClick={() => mudaMes(1)}>›</Botao>
      </div>

      <Card>
        <div className="grid grid-cols-7 gap-[3px] text-center">
          {SEMANA.map((s, i) => <div key={i} className="py-1 text-xs text-suave">{s}</div>)}
          {Array.from({ length: vazios }, (_, i) => <div key={'v' + i} />)}
          {Array.from({ length: ultimo }, (_, i) => {
            const d = `${mes}-${String(i + 1).padStart(2, '0')}`
            const cores = [...new Set(itensDoDia(d, fontes).map((x) => x.cor))].slice(0, 4)
            const sel = d === dia
            return (
              <button
                key={d}
                onClick={() => setDia(d)}
                aria-label={`Dia ${i + 1}`}
                aria-pressed={sel}
                className={`min-h-12 rounded-[10px] py-1.5 text-[15px] ${sel ? 'bg-marrom text-white' : ''} ${d === t && !sel ? 'outline-2 outline-cobre' : ''}`}
              >
                {i + 1}
                <div className="mt-0.5 flex h-[7px] justify-center gap-[3px]">
                  {cores.map((c) => <span key={c} className="h-[7px] w-[7px] rounded-full" style={{ background: c }} />)}
                </div>
              </button>
            )
          })}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-suave">
          {LEGENDA.map(([k, rotulo]) => (
            <span key={k} className="inline-flex items-center gap-1">
              <span className="h-[7px] w-[7px] rounded-full" style={{ background: CORES[k] }} />
              {rotulo}
            </span>
          ))}
        </div>
      </Card>

      </div>
      <div className="lg:pt-2">
      <div className="flex items-center justify-between gap-2">
        <Titulo>{br(dia)}</Titulo>
        <Botao edita className="min-h-9 py-1.5 text-sm" onClick={() => setEditando('novo')}>+ Compromisso</Botao>
      </div>
      {itens.length ? (
        itens.map((it, i) =>
          it.evento ? (
            <button key={i} className="block w-full text-left" onClick={() => setEditando(it.evento!)}>
              <Card>
                <Ponto cor={it.cor} /> <b>{it.texto}</b>
                {it.evento.obs && <div className="whitespace-pre-wrap text-sm text-suave">{it.evento.obs}</div>}
              </Card>
            </button>
          ) : (
            <Card key={i}>
              <Ponto cor={it.cor} /> {it.texto}
            </Card>
          ),
        )
      ) : (
        <Card className="text-center text-suave">Nada neste dia.</Card>
      )}

      <a
        className="mt-3 inline-flex min-h-9 items-center rounded-[10px] border border-borda px-3 text-sm font-semibold text-marrom"
        href={`https://wa.me/?text=${encodeURIComponent(textoAgendaMes(mes, { eventos, filhos, festas }))}`}
        target="_blank"
        rel="noopener"
      >
        Enviar agenda de {nomeMes(mes).split(' ')[0].toLowerCase()} no WhatsApp
      </a>

      </div>
      </div>

      {editando && (
        <Formulario
          titulo={editando === 'novo' ? 'Novo compromisso' : 'Editar compromisso'}
          campos={CAMPOS}
          inicial={editando === 'novo' ? { data: dia, tipo: TIPOS_EVENTO[0] } : { ...editando, hora: editando.hora?.slice(0, 5) ?? '' }}
          onSalvar={async (v) => {
            await salvar.mutateAsync({ id: editando === 'novo' ? undefined : editando.id, dados: v })
            const d = String(v.data)
            setDia(d)
            setMes(d.slice(0, 7))
          }}
          onExcluir={editando === 'novo' ? undefined : () => excluir.mutateAsync(editando.id)}
          onFechar={() => setEditando(null)}
        />
      )}
    </>
  )
}

function Ponto({ cor }: { cor: string }) {
  return <span className="inline-block h-2 w-2 rounded-full align-middle" style={{ background: cor }} />
}
