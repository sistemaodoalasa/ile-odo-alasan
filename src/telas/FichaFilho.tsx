import { pode, useEdita } from '../lib/permissoes'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '../lib/auth'
import type { Campo } from '../lib/campos'
import { useParametros } from '../lib/config'
import { addMes, anosDesde, br, hoje, mesAtual, mesCurto, mesesEntre } from '../lib/datas'
import { ativoNoMes, indexarMensalidades, reais, useMensalidades } from '../lib/financas'
import { useClientes, useJogos } from '../lib/buzios'
import {
  camposFilho, linkWhats, obrigacoesDe, paraBanco, paraFormulario,
  useAlternarObrigacao, useEwos, useExcluirFilho, useExcluirRegistro, useFilhos,
  useObrigacoesPagas, useRegistros, useSalvarEwos, useSalvarFilho, useSalvarRegistro, type Registro,
} from '../lib/filhos'
import Formulario from '../componentes/Formulario'
import { Botao, Card, Pill, Titulo } from '../componentes/ui'

export default function FichaFilho({ id, onVoltar }: { id: string; onVoltar: () => void }) {
  const { perfil } = useAuth()
  const ehIya = perfil?.papel === 'iya'
  const { data: filhos = [] } = useFilhos()
  const { data: pagas } = useObrigacoesPagas()
  const { data: registros = [] } = useRegistros(id)
  const { data: p } = useParametros()
  const salvar = useSalvarFilho()
  const excluir = useExcluirFilho()
  const alternar = useAlternarObrigacao()
  const salvarRegistro = useSalvarRegistro()
  const excluirRegistro = useExcluirRegistro()

  const edita = useEdita()
  const [editando, setEditando] = useState(false)
  const [registro, setRegistro] = useState<Registro | 'novo' | null>(null)

  const campos = useMemo(() => camposFilho(p?.filhos.cargos ?? [], p?.filhos.campos_extras ?? []), [p])
  const camposRegistro: Campo[] = useMemo(
    () => [
      { k: 'tipo', rotulo: 'O que foi', tipo: 'escolha', opcoes: p?.filhos.tipos_registro ?? [], obrigatorio: true },
      { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
      { k: 'detalhes', rotulo: 'Detalhes', tipo: 'area' },
    ],
    [p],
  )

  const f = filhos.find((x) => x.id === id)
  if (!f) return <Card className="mt-4 text-suave">Carregando…</Card>

  const idade = anosDesde(f.nasc)
  const santo = anosDesde(f.feitura)
  const obs = obrigacoesDe(f, pagas?.get(f.id))
  const extras = (p?.filhos.campos_extras ?? []).map((e) => [e.nome, f.extras?.[e.nome]] as const).filter(([, v]) => v != null && v !== '')

  return (
    <>
      <Botao variante="leve" className="mt-3 min-h-9 py-1.5 text-sm" onClick={onVoltar}>‹ Todos os filhos</Botao>

      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-titulo text-2xl font-bold">{f.nome}</div>
            {f.orunko && <div className="font-titulo text-[15px] font-bold text-marrom">{f.orunko}</div>}
          </div>
          {f.cargo && <Pill>{f.cargo}</Pill>}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Botao className="min-h-9 py-1.5 text-sm" onClick={() => setEditando(true)}>{edita ? 'Editar ficha' : 'Ver ficha completa'}</Botao>
          <Botao edita variante="leve" className="min-h-9 py-1.5 text-sm" onClick={() => setRegistro('novo')}>+ Registro</Botao>
          {f.tel && (
            <a
              className="inline-flex min-h-9 items-center rounded-[10px] bg-[#25d366] px-3 text-sm font-bold text-[#0b2914]"
              href={linkWhats(f.tel, `Axé, ${f.nome.split(' ')[0]}!`)}
              target="_blank"
              rel="noopener"
            >
              WhatsApp
            </a>
          )}
        </div>
      </Card>

      <Titulo>Dados pessoais</Titulo>
      <Card>
        <Lista
          itens={[
            ['Nascimento', f.nasc && `${br(f.nasc)}${idade != null ? ` (${idade} anos)` : ''}`],
            ['WhatsApp', f.tel],
            ['Endereço', f.endereco],
            ['Emergência', f.contato_emergencia],
            ['Na casa desde', br(f.entrada)],
            ['Veio de', f.casa_origem],
            ['Saída', br(f.saida)],
          ]}
          vazio="Sem dados. Toque em Editar ficha."
        />
      </Card>

      <Titulo>Vida de santo</Titulo>
      <Card>
        <Lista
          itens={[
            ['Orixá', f.orixa && `${f.orixa}${f.qualidade ? ` (${f.qualidade})` : ''}`],
            ['Juntó', f.junto],
            ['Odú', f.odu],
            ['Odú da feitura', f.odu_feitura],
            ['Feitura', f.feitura && `${br(f.feitura)}${santo != null && santo >= 0 ? ` (${santo} ${santo === 1 ? 'ano' : 'anos'} de santo)` : ''}`],
            ['Iniciado(a) por', f.iniciador],
            ['Ojubonã', f.ojubona],
            ['Barco', [f.posicao_barco, f.barco].filter(Boolean).join(' · ')],
          ]}
          vazio="Ainda não preenchido."
        />

        {obs.length > 0 && (
          <Bloco titulo="Obrigações">
            <p className="m-0 mb-1.5 text-xs text-suave">{edita ? 'Toque numa obrigação para marcar como paga hoje, ou para desmarcar.' : 'Obrigações pagas e a pagar.'}</p>
            <div className="flex flex-wrap gap-1.5">
              {obs.map((o) => (
                <button
                  key={o.anos}
                  disabled={alternar.isPending || !edita}
                  onClick={() => alternar.mutate({ filho_id: f.id, anos: o.anos, paga: !!o.paga })}
                >
                  <Pill tom={o.paga ? 'ok' : o.atrasada ? 'erro' : undefined}>
                    {o.anos} {o.anos > 1 ? 'anos' : 'ano'} · {o.paga ? `✓ ${br(o.paga)}` : o.atrasada ? `! ${br(o.data)}` : br(o.data)}
                  </Pill>
                </button>
              ))}
            </div>
          </Bloco>
        )}

        {(f.ibas.length > 0 || f.trouxe_ibas || f.ibas_obs) && (
          <Bloco titulo="Ibás">
            <div>
              {f.ibas.join(', ') || '—'}
              {f.trouxe_ibas && <b> · trouxe de outra casa</b>}
            </div>
            {f.ibas_obs && <div className="whitespace-pre-wrap text-sm text-suave">{f.ibas_obs}</div>}
          </Bloco>
        )}

        {ehIya && <Ewos filhoId={f.id} />}
      </Card>

      <Titulo>Deká, cargos e registros</Titulo>
      {registros.length ? (
        <Card>
          {registros.map((r) => (
            <button key={r.id} onClick={() => setRegistro(r)} className="flex w-full justify-between gap-2 border-b border-borda py-1.5 text-left last:border-0">
              <div>
                <b>{r.tipo}</b>
                {r.detalhes && <div className="whitespace-pre-wrap text-sm text-suave">{r.detalhes}</div>}
              </div>
              <span className="shrink-0 text-sm text-suave">{br(r.data)}</span>
            </button>
          ))}
        </Card>
      ) : (
        <Card className="text-center text-suave">Nenhum registro. Use + Registro para anotar deká, cargos, bori, ebós…</Card>
      )}

      {pode(perfil, 'financas') && <HistoricoMensalidades filhoId={f.id} />}
      {pode(perfil, 'buzios') && <ResumoBuzios filhoId={f.id} />}

      {extras.length > 0 && (
        <>
          <Titulo>Campos extras</Titulo>
          <Card>
            <Lista itens={extras.map(([k, v]) => [k, String(v)] as const)} vazio="" />
          </Card>
        </>
      )}

      {f.obs && (
        <>
          <Titulo>Observações</Titulo>
          <Card className="whitespace-pre-wrap">{f.obs}</Card>
        </>
      )}

      {editando && (
        <Formulario
          titulo={`Ficha de ${f.nome}`}
          campos={campos}
          inicial={paraFormulario(f)}
          onSalvar={(v) => salvar.mutateAsync({ id: f.id, dados: paraBanco(v, f.extras) })}
          onExcluir={async () => {
            await excluir.mutateAsync(f.id)
            onVoltar()
          }}
          onFechar={() => setEditando(false)}
        />
      )}

      {registro && (
        <Formulario
          titulo={registro === 'novo' ? 'Novo registro' : 'Editar registro'}
          campos={camposRegistro}
          inicial={registro === 'novo' ? { data: hoje() } : registro}
          onSalvar={(v) =>
            salvarRegistro.mutateAsync(registro === 'novo' ? { dados: { ...v, filho_id: f.id } } : { id: registro.id, dados: v })
          }
          onExcluir={registro === 'novo' ? undefined : () => excluirRegistro.mutateAsync(registro.id)}
          onFechar={() => setRegistro(null)}
        />
      )}
    </>
  )
}

/** Jogos de búzios do filho e clientes que ele indicou. */
function ResumoBuzios({ filhoId }: { filhoId: string }) {
  const { data: jogos = [] } = useJogos()
  const { data: clientes = [] } = useClientes()
  const meus = jogos.filter((j) => j.filho_id === filhoId && j.data).sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''))
  const indicados = clientes.filter((c) => c.indicado_por === filhoId)
  const jogosIndicados = jogos.filter((j) => indicados.some((c) => c.id === j.cliente_id) && j.situacao === 'Realizado')
  if (!meus.length && !indicados.length) return null
  return (
    <>
      <Titulo>Búzios</Titulo>
      <Card>
        {meus.length > 0 && (
          <div>
            {meus.length} {meus.length === 1 ? 'jogo' : 'jogos'} · último em {br(meus[0].data)}
            {meus[0].disse && <div className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-suave">{meus[0].disse}</div>}
          </div>
        )}
        {indicados.length > 0 && (
          <div className={meus.length ? 'mt-2 border-t border-borda pt-2' : ''}>
            Indicou <b>{indicados.length}</b> {indicados.length === 1 ? 'cliente' : 'clientes'} ({jogosIndicados.length} {jogosIndicados.length === 1 ? 'jogo realizado' : 'jogos realizados'}):
            <div className="text-sm text-suave">{indicados.map((c) => c.nome).join(', ')}</div>
          </div>
        )}
      </Card>
    </>
  )
}

/** Últimos 12 meses de mensalidade do filho. */
function HistoricoMensalidades({ filhoId }: { filhoId: string }) {
  const { data: ms = [] } = useMensalidades()
  const { data: filhos = [] } = useFilhos()
  const { data: p } = useParametros()
  const f = filhos.find((x) => x.id === filhoId)
  if (!f || !p) return null

  const achar = indexarMensalidades(ms)
  const atual = mesAtual()
  const meses = mesesEntre(addMes(atual, -11), atual).filter((m) => ativoNoMes(f, m))
  const pagos = ms.filter((m) => m.filho_id === filhoId && m.situacao === 'pago')
  const total = pagos.reduce((s, m) => s + Number(m.valor ?? 0), 0)

  return (
    <>
      <Titulo>Mensalidades</Titulo>
      <Card>
        <div className="flex flex-wrap gap-1.5">
          {meses.map((m) => {
            const r = achar(filhoId, m)
            const conta = m >= p.financas.inicio_mensalidades
            const aberto = !r && conta && m < atual
            return (
              <Pill key={m} tom={r?.situacao === 'pago' ? 'ok' : aberto ? 'erro' : undefined}>
                {mesCurto(m)} {r?.situacao === 'pago' ? '✓' : r ? '—' : aberto ? '✗' : ''}
              </Pill>
            )
          })}
        </div>
        <div className="mt-1.5 text-sm text-suave">
          ✓ pago · — não devido · ✗ em aberto. Total pago desde o início: <b>{reais(total)}</b>
        </div>
      </Card>
    </>
  )
}

function Ewos({ filhoId }: { filhoId: string }) {
  const { data = '', isLoading } = useEwos(filhoId, true)
  const salvar = useSalvarEwos()
  const [texto, setTexto] = useState('')
  useEffect(() => setTexto(data), [data])

  return (
    <Bloco titulo="Ewós e quizilas" nota="🔒 só a Iyá vê">
      {isLoading ? (
        <span className="text-suave">Carregando…</span>
      ) : (
        <>
          <textarea
            rows={3}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2 text-base"
          />
          {texto !== data && (
            <Botao className="mt-2 min-h-9 py-1.5 text-sm" disabled={salvar.isPending} onClick={() => salvar.mutate({ filho_id: filhoId, ewos: texto })}>
              {salvar.isPending ? 'Salvando…' : 'Salvar ewós'}
            </Botao>
          )}
        </>
      )}
    </Bloco>
  )
}

function Bloco({ titulo, nota, children }: { titulo: string; nota?: string; children: ReactNode }) {
  return (
    <div className="mt-2.5 border-t border-borda pt-2">
      <div className="mb-1 flex justify-between">
        <span className="font-titulo text-[15px] font-bold text-marrom">{titulo}</span>
        {nota && <span className="text-xs font-semibold text-suave">{nota}</span>}
      </div>
      {children}
    </div>
  )
}

function Lista({ itens, vazio }: { itens: (readonly [string, string | null | undefined | false | ''])[]; vazio: string }) {
  const r = itens.filter(([, v]) => v)
  if (!r.length) return <span className="text-suave">{vazio}</span>
  return (
    <dl className="m-0 grid grid-cols-[minmax(0,9em)_minmax(0,1fr)] gap-x-2.5 gap-y-0.5 text-[15px]">
      {r.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-suave">{k}</dt>
          <dd className="m-0">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
