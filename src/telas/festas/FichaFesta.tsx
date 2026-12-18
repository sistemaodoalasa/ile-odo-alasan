import { useAuth } from '../../lib/auth'
import { pode, useEdita } from '../../lib/permissoes'
import { useMemo, useState, type ReactNode } from 'react'
import { confirmar, avisar } from '../../lib/avisos'
import { mensagemErro, numero, type Campo } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { br, hoje } from '../../lib/datas'
import { ativo, linkWhats, useFilhos } from '../../lib/filhos'
import { reais, useLancamentos } from '../../lib/financas'
import { entradaDeDoacao, fq } from '../../lib/estoque'
import {
  novoId, pagamentosDa, resumoFesta, useAtualizarListas, useContribuicoes, useContribuir, useExcluirFesta,
  useExcluirPagamento, useFestas, usePagarCusto, useSalvarFesta, type Material, type Tarefa,
} from '../../lib/festas'
import Formulario from '../../componentes/Formulario'
import { Botao, Card, Pill, Titulo } from '../../componentes/ui'
import { camposFesta, festaParaBanco } from './Festas'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'
const campo = 'block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2 text-base'

export default function FichaFesta({ id, onVoltar }: { id: string; onVoltar: () => void }) {
  const { data: festas = [] } = useFestas()
  const { data: filhos = [] } = useFilhos()
  const { data: ls = [] } = useLancamentos()
  const { data: contribs = [] } = useContribuicoes(id)
  const { data: p } = useParametros()
  const salvar = useSalvarFesta()
  const excluir = useExcluirFesta()
  const listas = useAtualizarListas()
  const pagarCusto = usePagarCusto()
  const contribuir = useContribuir()
  const excluirPag = useExcluirPagamento()

  const edita = useEdita()
  const { perfil } = useAuth()
  const [editando, setEditando] = useState(false)
  const [tarefaEd, setTarefaEd] = useState<Tarefa | null>(null)
  const [materialEd, setMaterialEd] = useState<Material | 'novo' | null>(null)
  const [novaTarefa, setNovaTarefa] = useState('')
  const [custoD, setCustoD] = useState('')
  const [custoV, setCustoV] = useState('')
  const [donoV, setDonoV] = useState('')
  const [outraQ, setOutraQ] = useState('')
  const [outraV, setOutraV] = useState('')

  const ativos = filhos.filter((f) => ativo(f))
  const campos = useMemo(() => camposFesta(p?.festas.tipos ?? [], ativos.map((f) => f.nome)), [p, ativos])

  const f = festas.find((x) => x.id === id)
  if (!f || !p) return <Card className="mt-4 text-suave">Carregando…</Card>

  const t = hoje()
  const r = resumoFesta(f, ls)
  const pags = pagamentosDa(ls, f.id)
  const pagoPor = (filhoId: string) => pags.filter((l) => l.filho_id === filhoId).reduce((s, l) => s + Number(l.valor), 0)
  const nome = (fid: string | null) => filhos.find((x) => x.id === fid)?.nome ?? ''
  const dono = contribs.find((c) => c.dono)
  const porFilho = contribs.filter((c) => !c.dono).sort((a, b) => nome(a.filho_id).localeCompare(nome(b.filho_id), 'pt'))
  const outras = pags.filter((l) => !l.filho_id)
  const faltaRec = f.materiais.filter((m) => !m.ok)

  const convite = `*Ilé Odò Àlasán Àse Ògòdó*\n${f.nome}\n📅 ${br(f.data)}${f.hora ? ` às ${f.hora.slice(0, 5)}` : ''}${f.orixa ? `\nOrixá: ${f.orixa}` : ''}\n\nContamos com a presença de todos. Axé!`
  const lembrete = `*Ilé Odò Àlasán Àse Ògòdó*\n${f.nome} — ${br(f.data)}\nContribuição por filho: *${reais(f.cota)}*\n\nAinda não contribuíram:\n${porFilho.filter((c) => pagoPor(c.filho_id) < Number(c.devido)).map((c) => `• ${nome(c.filho_id)}`).join('\n') || 'Todos já contribuíram. Axé!'}`
  const linhaMat = (m: Material) => `• ${m.q ? `${fq(m.q)} ${m.un ?? ''} — ` : ''}${m.t}`
  const textoMateriais = `*Ilé Odò Àlasán Àse Ògòdó*\n${f.nome} — ${br(f.data)}\n*Doação de materiais*\n${
    f.materiais.filter((m) => !m.quem && !m.ok).length ? `\n🙏 Precisamos de:\n${f.materiais.filter((m) => !m.quem && !m.ok).map(linhaMat).join('\n')}` : ''
  }${f.materiais.filter((m) => m.quem && !m.ok).length ? `\n\n📦 Já combinado:\n${f.materiais.filter((m) => m.quem && !m.ok).map((m) => `${linhaMat(m)} (${m.quem})`).join('\n')}` : ''}${
    f.materiais.filter((m) => m.ok).length ? `\n\n✅ Já recebido:\n${f.materiais.filter((m) => m.ok).map(linhaMat).join('\n')}` : ''
  }\n\nQuem puder ajudar, avise. Axé!`

  const atualizarTarefas = (tarefas: Tarefa[], aviso?: string) => listas.mutate({ id: f.id, tarefas, aviso })
  const atualizarMateriais = (materiais: Material[], aviso?: string) => listas.mutate({ id: f.id, materiais, aviso })

  async function pagarFilho(filhoId: string, devido: number) {
    if (pagoPor(filhoId) >= devido) {
      if (!(await confirmar({ titulo: 'Desfazer a contribuição?', texto: `Os pagamentos de ${nome(filhoId)} nesta festa saem do caixa.`, botao: 'Desfazer', perigo: true }))) return
      for (const l of pags.filter((x) => x.filho_id === filhoId)) await excluirPag.mutateAsync(l.id)
      return
    }
    contribuir.mutate({ festa: f!, filho_id: filhoId, quem: nome(filhoId), valor: devido - pagoPor(filhoId), data: t })
  }

  async function receberNoEstoque(m: Material) {
    try {
      await entradaDeDoacao({ t: m.t, q: m.q ?? undefined, un: m.un ?? undefined, quem: m.quem ?? undefined }, f!)
      atualizarMateriais(f!.materiais.map((x) => (x.id === m.id ? { ...x, est: true } : x)), 'Entrada no estoque registrada')
    } catch (err) {
      avisar('Não foi possível dar entrada no estoque. ' + mensagemErro(err), 'erro')
    }
  }

  const camposTarefa: Campo[] = [
    { k: 't', rotulo: 'Tarefa', obrigatorio: true },
    { k: 'resp', rotulo: 'Responsável', tipo: 'lista', opcoes: ativos.map((x) => x.nome) },
    { k: 'prazo', rotulo: 'Prazo', tipo: 'data' },
  ]
  const camposMaterial: Campo[] = [
    { k: 't', rotulo: 'Material', obrigatorio: true },
    { k: 'q', rotulo: 'Quantidade', tipo: 'numero' },
    { k: 'un', rotulo: 'Unidade', tipo: 'lista', opcoes: p.estoque.unidades },
    { k: 'quem', rotulo: 'Quem vai trazer (opcional)', tipo: 'lista', opcoes: ativos.map((x) => x.nome) },
  ]

  return (
    <>
      <Botao variante="leve" className="mt-3 min-h-9 py-1.5 text-sm" onClick={onVoltar}>‹ Todas as festas</Botao>

      <Card>
        <div className="flex items-start justify-between gap-2">
          <Pill>{f.tipo}</Pill>
          <Botao variante="leve" className={pequeno} onClick={() => setEditando(true)}>{edita ? 'Editar' : 'Detalhes'}</Botao>
        </div>
        <div className="mt-1.5 font-titulo text-2xl font-bold">{f.nome}</div>
        <div className="text-suave">
          {br(f.data)}{f.hora ? ` às ${f.hora.slice(0, 5)}` : ''}
          {f.data >= t && ` · faltam ${Math.round((Date.parse(f.data) - Date.parse(t)) / 864e5)} dias`}
        </div>
        <div className="text-sm text-suave">
          {[f.orixa && `Orixá: ${f.orixa}`, f.filho_id && `Filho(a): ${nome(f.filho_id)}`, f.responsaveis && `Organização: ${f.responsaveis}`].filter(Boolean).join(' · ')}
        </div>
        {f.obs && <div className="mt-1.5 whitespace-pre-wrap">{f.obs}</div>}
        <a className={`mt-2 inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={`https://wa.me/?text=${encodeURIComponent(convite)}`} target="_blank" rel="noopener">
          Enviar convite no WhatsApp
        </a>
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Custos previstos</div>
            <div className="font-titulo text-2xl font-bold text-erro">{reais(r.custos)}</div>
            <div className="text-sm text-suave">{reais(r.pagos)} já pagos</div>
          </div>
          <div>
            <div className="text-sm text-suave">Arrecadado</div>
            <div className="font-titulo text-2xl font-bold text-ok">{reais(r.arrecadado)}</div>
            <div className="text-sm text-suave">{r.arrecadado >= r.custos ? `Sobra ${reais(r.arrecadado - r.custos)}` : `Falta ${reais(r.custos - r.arrecadado)}`}</div>
          </div>
        </div>
      </Card>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
        <div>
          <Bloco titulo={`Tarefas (${r.tarefasOk}/${r.tarefas})`}>
            {r.tarefas > 0 && (
              <div className="mb-1.5 h-2 overflow-hidden rounded-md bg-borda">
                <i className="block h-full bg-cobre" style={{ width: `${Math.round((r.tarefasOk / r.tarefas) * 100)}%` }} />
              </div>
            )}
            {f.tarefas.map((x) => {
              const atrasada = !x.ok && x.prazo && x.prazo < t
              return (
                <div key={x.id} className="flex items-start gap-2.5 border-b border-borda py-1.5 last:border-0">
                  <input
                    type="checkbox"
                    aria-label={x.t}
                    className="mt-0.5 h-[22px] w-[22px] shrink-0 accent-[var(--br)]"
                    checked={x.ok}
                    disabled={!edita}
                    onChange={() => atualizarTarefas(f.tarefas.map((y) => (y.id === x.id ? { ...y, ok: !y.ok } : y)), x.ok ? 'Tarefa reaberta' : 'Tarefa concluída')}
                  />
                  <button className="min-w-0 flex-1 text-left" onClick={() => setTarefaEd(x)}>
                    <div className={x.ok ? 'text-suave line-through' : ''}>{x.t}</div>
                    {(x.resp || x.prazo) && (
                      <div className={`text-sm ${atrasada ? 'font-bold text-erro' : 'text-suave'}`}>
                        {[x.resp, x.prazo && `até ${br(x.prazo)}${atrasada ? ' (atrasada)' : ''}`].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </button>
                </div>
              )
            })}
            {edita && <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!novaTarefa.trim()) return
                atualizarTarefas([...f.tarefas, { id: novoId(), t: novaTarefa.trim(), ok: false, prazo: null, resp: null }], 'Tarefa adicionada')
                setNovaTarefa('')
              }}
            >
              <input className={campo} placeholder="Nova tarefa" value={novaTarefa} onChange={(e) => setNovaTarefa(e.target.value)} />
              <Botao type="submit" className={pequeno}>+</Botao>
            </form>}
          </Bloco>

          <Bloco titulo="Custos">
            {f.custos.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 border-b border-borda py-1.5 last:border-0">
                <div>
                  <div>{c.d}</div>
                  <b>{reais(c.v)}</b>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Botao variante={c.pg ? 'cheio' : 'leve'} className={`${pequeno} ${c.pg ? 'bg-ok' : ''}`} disabled={pagarCusto.isPending || !edita} onClick={() => pagarCusto.mutate({ festa: f, custo: c })}>
                    {c.pg ? '✓ Pago' : 'A pagar'}
                  </Botao>
                  {edita && !c.pg && (
                    <button
                      className="text-xl text-suave"
                      aria-label={`Remover ${c.d}`}
                      onClick={async () => (await confirmar({ titulo: 'Remover este custo?', texto: c.d, botao: 'Remover', perigo: true })) && listas.mutate({ id: f.id, custos: f.custos.filter((x) => x.id !== c.id), aviso: 'Custo removido' })}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            ))}
            {edita && <form
              className="mt-2 grid grid-cols-[1fr_7rem_auto] gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const v = numero(custoV)
                if (!custoD.trim() || !v) return avisar('Preencha o que é e o valor', 'erro')
                listas.mutate({ id: f.id, custos: [...f.custos, { id: novoId(), d: custoD.trim(), v, pg: false, lanc: null }], aviso: 'Custo lançado' })
                setCustoD('')
                setCustoV('')
              }}
            >
              <input className={campo} placeholder="O que é (ex.: bebidas)" value={custoD} onChange={(e) => setCustoD(e.target.value)} />
              <input className={campo} inputMode="decimal" placeholder="Valor" value={custoV} onChange={(e) => setCustoV(e.target.value)} />
              <Botao type="submit" className={pequeno}>+</Botao>
            </form>}
            <p className="mb-0 text-xs text-suave">Ao marcar como pago, o custo entra como saída no caixa.</p>
          </Bloco>
        </div>

        <div>
          <Bloco titulo={`Doação de materiais (${f.materiais.filter((m) => m.ok).length}/${f.materiais.length})`}>
            {f.materiais.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 border-b border-borda py-1.5 last:border-0">
                <button className="min-w-0 text-left" onClick={() => setMaterialEd(m)}>
                  <div>{m.q ? <b>{fq(m.q)} {m.un} — </b> : null}{m.t}</div>
                  <div className="text-sm text-suave">
                    {m.quem ? `Quem traz: ${m.quem}` : m.ok ? 'Recebido' : <span className="text-erro">Ninguém assumiu ainda</span>}
                    {m.est && ' · no estoque'}
                  </div>
                </button>
                <div className="flex shrink-0 gap-1.5">
                  {m.ok && !m.est && edita && pode(perfil, 'estoque', 'editar') && <Botao variante="leve" className={pequeno} onClick={() => receberNoEstoque(m)}>→ Estoque</Botao>}
                  <Botao
                    variante={m.ok ? 'cheio' : 'leve'}
                    className={`${pequeno} ${m.ok ? 'bg-ok' : ''}`}
                    disabled={!edita}
                    onClick={() => atualizarMateriais(f.materiais.map((x) => (x.id === m.id ? { ...x, ok: !x.ok } : x)), m.ok ? 'Material marcado como pendente' : 'Material recebido')}
                  >
                    {m.ok ? '✓ Recebido' : 'Falta'}
                  </Botao>
                </div>
              </div>
            ))}
            <div className="mt-2 flex flex-wrap gap-2">
              <Botao edita className={pequeno} onClick={() => setMaterialEd('novo')}>+ Material</Botao>
              {f.materiais.length > 0 && (
                <a className={`inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={`https://wa.me/?text=${encodeURIComponent(textoMateriais)}`} target="_blank" rel="noopener">
                  Pedir no WhatsApp{faltaRec.length ? ` (${faltaRec.length})` : ''}
                </a>
              )}
            </div>
            <p className="mb-0 text-xs text-suave">Ao receber, toque em → Estoque para dar entrada do material doado.</p>
          </Bloco>

          <Bloco titulo="Arrecadação">
            {dono && (
              <div className="mb-3 border-b border-borda pb-3">
                <div className="font-semibold">Contribuição de {nome(dono.filho_id)} (ajodún)</div>
                <div className="flex items-center justify-between text-sm text-suave">
                  <span>Combinado: <b>{reais(dono.devido)}</b> · pago {reais(pagoPor(dono.filho_id))}</span>
                  <Pill tom={pagoPor(dono.filho_id) >= Number(dono.devido) && Number(dono.devido) > 0 ? 'ok' : pagoPor(dono.filho_id) ? undefined : 'erro'}>
                    {pagoPor(dono.filho_id) >= Number(dono.devido) && Number(dono.devido) > 0 ? 'Quitado' : pagoPor(dono.filho_id) ? 'Parcial' : 'Não pagou'}
                  </Pill>
                </div>
                {pags.filter((l) => l.filho_id === dono.filho_id).map((l) => (
                  <div key={l.id} className="flex justify-between py-0.5 text-sm">
                    <span className="text-suave">{br(l.data)}</span>
                    <span>
                      <b className="text-ok">{reais(l.valor)}</b>{' '}
                      {edita && <button className="text-suave" aria-label="Excluir pagamento" onClick={async () => (await confirmar({ titulo: 'Excluir este pagamento?', botao: 'Excluir', perigo: true })) && excluirPag.mutate(l.id)}>×</button>}
                    </span>
                  </div>
                ))}
                {edita && <form
                  className="mt-1.5 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const v = numero(donoV)
                    if (!v) return avisar('Informe o valor', 'erro')
                    contribuir.mutate({ festa: f, filho_id: dono.filho_id, quem: nome(dono.filho_id), valor: v, data: t })
                    setDonoV('')
                  }}
                >
                  <input className={campo} inputMode="decimal" placeholder="Valor pago agora" value={donoV} onChange={(e) => setDonoV(e.target.value)} />
                  <Botao type="submit" className={`${pequeno} shrink-0`}>+ Pagamento</Botao>
                </form>}
                {(() => {
                  const fd = filhos.find((x) => x.id === dono.filho_id)
                  const falta = Number(dono.devido) - pagoPor(dono.filho_id)
                  return fd?.tel && falta > 0 ? (
                    <a className={`mt-2 inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} target="_blank" rel="noopener"
                      href={linkWhats(fd.tel, `Axé, ${fd.nome.split(' ')[0]}! Sobre a contribuição do seu ajodún (${br(f.data)}): combinado ${reais(dono.devido)}, já recebido ${reais(pagoPor(dono.filho_id))}, falta ${reais(falta)}.`)}>
                      Lembrar pelo WhatsApp
                    </a>
                  ) : null
                })()}
              </div>
            )}

            {porFilho.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-suave">Contribuição por filho: <b>{reais(f.cota)}</b></span>
                  <Pill>{porFilho.filter((c) => pagoPor(c.filho_id) >= Number(c.devido)).length}/{porFilho.length}</Pill>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {porFilho.map((c) => {
                    const pago = pagoPor(c.filho_id) >= Number(c.devido)
                    return (
                      <Botao key={c.filho_id} variante={pago ? 'cheio' : 'leve'} className={`min-h-8 px-2.5 py-1 text-sm ${pago ? 'bg-ok' : ''}`} disabled={!edita} onClick={() => pagarFilho(c.filho_id, Number(c.devido))}>
                        {pago ? '✓ ' : ''}{nome(c.filho_id).split(' ')[0]}
                      </Botao>
                    )
                  })}
                </div>
                {edita && <p className="mb-0 text-xs text-suave">Toque no nome quando o filho pagar. Tocar de novo desfaz.</p>}
                <a className={`mt-2 inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={`https://wa.me/?text=${encodeURIComponent(lembrete)}`} target="_blank" rel="noopener">
                  Lembrar contribuição no WhatsApp
                </a>
              </>
            ) : (
              <div className="text-sm text-suave">Sem contribuição por filho. Para definir um valor, toque em Editar.</div>
            )}

            <div className="mt-3 border-t border-borda pt-2 font-semibold">Outras contribuições</div>
            {outras.map((l) => (
              <div key={l.id} className="flex justify-between py-0.5">
                <span>{l.descricao.replace(/^Contribuição de /, '').replace(` — ${f.nome}`, '')}</span>
                <span>
                  <b className="text-ok">{reais(l.valor)}</b>{' '}
                  {edita && <button className="text-suave" aria-label="Excluir" onClick={async () => (await confirmar({ titulo: 'Excluir esta contribuição?', botao: 'Excluir', perigo: true })) && excluirPag.mutate(l.id)}>×</button>}
                </span>
              </div>
            ))}
            {edita && <form
              className="mt-1.5 grid grid-cols-[1fr_7rem_auto] gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const v = numero(outraV)
                if (!outraQ.trim() || !v) return avisar('Preencha quem e o valor', 'erro')
                contribuir.mutate({ festa: f, filho_id: null, quem: outraQ.trim(), valor: v, data: t })
                setOutraQ('')
                setOutraV('')
              }}
            >
              <input className={campo} placeholder="Quem contribuiu" value={outraQ} onChange={(e) => setOutraQ(e.target.value)} />
              <input className={campo} inputMode="decimal" placeholder="Valor" value={outraV} onChange={(e) => setOutraV(e.target.value)} />
              <Botao type="submit" className={pequeno}>+</Botao>
            </form>}
            <p className="mb-0 text-xs text-suave">Todas as contribuições entram no caixa da casa.</p>
          </Bloco>
        </div>
      </div>

      {editando && (
        <Formulario
          titulo={`Editar ${f.nome}`}
          campos={campos}
          inicial={{
            ...f,
            hora: f.hora?.slice(0, 5) ?? '',
            filho_nome: nome(f.filho_id),
            cota: String(f.cota ?? 0).replace('.', ','),
            contribuicao_dono: String(f.contribuicao_dono ?? 0).replace('.', ','),
          }}
          onSalvar={(v) => salvar.mutateAsync({ id: f.id, dados: festaParaBanco(v, filhos), filhos })}
          onExcluir={async () => {
            await excluir.mutateAsync(f.id)
            onVoltar()
          }}
          onFechar={() => setEditando(false)}
        />
      )}

      {tarefaEd && (
        <Formulario
          titulo="Tarefa"
          campos={camposTarefa}
          inicial={tarefaEd}
          onSalvar={(v) =>
            listas.mutateAsync({ id: f.id, tarefas: f.tarefas.map((x) => (x.id === tarefaEd.id ? { ...x, t: String(v.t), resp: (v.resp as string) ?? null, prazo: (v.prazo as string) ?? null } : x)), aviso: 'Tarefa salva' })
          }
          onExcluir={() => listas.mutateAsync({ id: f.id, tarefas: f.tarefas.filter((x) => x.id !== tarefaEd.id), aviso: 'Tarefa removida' })}
          onFechar={() => setTarefaEd(null)}
        />
      )}

      {materialEd && (
        <Formulario
          titulo={materialEd === 'novo' ? 'Material para doação' : 'Editar material'}
          campos={camposMaterial}
          inicial={materialEd === 'novo' ? { q: '1', un: 'un' } : { ...materialEd, q: materialEd.q == null ? '' : fq(materialEd.q) }}
          onSalvar={(v) => {
            const dados = { t: String(v.t), q: (v.q as number) ?? null, un: (v.un as string) ?? null, quem: (v.quem as string) ?? null }
            const materiais =
              materialEd === 'novo'
                ? [...f.materiais, { id: novoId(), ...dados, ok: false, est: false }]
                : f.materiais.map((x) => (x.id === materialEd.id ? { ...x, ...dados } : x))
            return listas.mutateAsync({ id: f.id, materiais, aviso: 'Material salvo' })
          }}
          onExcluir={materialEd === 'novo' ? undefined : () => listas.mutateAsync({ id: f.id, materiais: f.materiais.filter((x) => x.id !== materialEd.id), aviso: 'Material removido' })}
          onFechar={() => setMaterialEd(null)}
        />
      )}
    </>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <Card>{children}</Card>
    </>
  )
}
