import { useEdita } from '../../lib/permissoes'
import { useMemo, useState } from 'react'
import type { Campo } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { br, ddmm, hoje, mesAtual, MESES } from '../../lib/datas'
import { reais } from '../../lib/financas'
import { useFestas } from '../../lib/festas'
import {
  baixo, camposItem, fq, itemParaBanco, useAlmox, useDesfazerMovimento, useExcluirItem, useImportarItens,
  useItens, useMovimentar, useMovimentos, useSalvarAlmox, useSalvarItem, type Item,
} from '../../lib/estoque'
import { confirmar } from '../../lib/avisos'
import Folha from '../../componentes/Folha'
import Formulario from '../../componentes/Formulario'
import Importador from '../../componentes/Importador'
import { Botao, Card, Linha, Tabela, Titulo } from '../../componentes/ui'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'
const COLS_ITEM = 'lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_8rem_7rem_9.5rem]'
const ABAS = [['itens', 'Itens'], ['movs', 'Movimentações'], ['rel', 'Relatórios']] as const

export default function Estoque() {
  const [aba, setAba] = useState<(typeof ABAS)[number][0]>('itens')
  return (
    <>
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
        {ABAS.map(([k, r]) => (
          <Botao key={k} variante={aba === k ? 'cheio' : 'leve'} className="min-h-9 shrink-0 py-1.5 text-sm" onClick={() => setAba(k)}>{r}</Botao>
        ))}
      </div>
      {aba === 'itens' && <Itens />}
      {aba === 'movs' && <Movimentacoes />}
      {aba === 'rel' && <Relatorios />}
    </>
  )
}

function Itens() {
  const { data: p } = useParametros()
  const { data: almox = [] } = useAlmox()
  const { data: itens = [], isLoading } = useItens()
  const { data: movs = [] } = useMovimentos()
  const { data: festas = [] } = useFestas()
  const salvar = useSalvarItem()
  const excluir = useExcluirItem()
  const importar = useImportarItens()
  const movimentar = useMovimentar()

  const [filtro, setFiltro] = useState('') // id do almoxarifado, '_' = sem, '' = todos
  const [busca, setBusca] = useState('')
  const [soFalta, setSoFalta] = useState(false)
  const [editando, setEditando] = useState<Item | 'novo' | null>(null)
  const [mov, setMov] = useState<{ item: Item; tipo: 'entrada' | 'saida' } | null>(null)
  const [importando, setImportando] = useState(false)
  const [gerenciar, setGerenciar] = useState(false)

  const campos = useMemo(() => camposItem(p?.estoque.categorias ?? [], p?.estoque.unidades ?? [], almox.map((a) => a.nome)), [p, almox])
  if (!p || isLoading) return <Card className="text-suave">Carregando…</Card>

  const nomeAlmox = (id: string | null) => almox.find((a) => a.id === id)?.nome ?? ''
  const acabando = itens.filter(baixo)
  const valorGuardado = itens.reduce((s, i) => s + Math.max(0, Number(i.qtd)) * Number(i.valor ?? 0), 0)
  const mes = mesAtual()
  const usadoMes = movs.filter((m) => m.tipo === 'saida' && m.data.slice(0, 7) === mes).reduce((s, m) => s + Number(m.qtd) * Number(m.valor_unit ?? 0), 0)
  const q = busca.trim().toLowerCase()
  const lista = itens
    .filter((i) => !filtro || (filtro === '_' ? !i.almox_id : i.almox_id === filtro))
    .filter((i) => !soFalta || baixo(i))
    .filter((i) => !q || [i.nome, i.local, i.categoria, nomeAlmox(i.almox_id)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => Number(baixo(b)) - Number(baixo(a)) || a.nome.localeCompare(b.nome, 'pt'))
  const festasRecentes = festas.filter((f) => f.data >= addDias(hoje(), -30)).map((f) => f.nome)

  const textoCompras =
    '*Ilé Odò Àlasán Àse Ògòdó — Lista de compras*\n\n' +
    acabando.map((i) => `• ${i.nome}${i.almox_id ? ` [${nomeAlmox(i.almox_id)}]` : ''} (tem ${fq(i.qtd)} ${i.unidade})${i.valor ? ` — ${reais(i.valor)}/${i.unidade}` : ''}`).join('\n')

  const camposEntrada: Campo[] = [
    { k: 'qtd', rotulo: `Quantidade (${mov?.item.unidade ?? ''})`, tipo: 'numero', obrigatorio: true },
    { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
    { k: 'motivo', rotulo: 'Motivo', dica: 'Ex.: compra, doação de fulano' },
    { k: 'valor_unit', rotulo: 'Valor de cada unidade nesta compra (R$)', tipo: 'numero' },
    { k: 'festa', rotulo: 'Comprado para a festa (opcional)', tipo: 'lista', opcoes: festasRecentes },
    { k: 'gasto', rotulo: 'Lançar esta compra nos gastos do caixa', tipo: 'sim' },
  ]
  const camposSaida: Campo[] = [
    { k: 'qtd', rotulo: `Quantidade (${mov?.item.unidade ?? ''})`, tipo: 'numero', obrigatorio: true },
    { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
    { k: 'motivo', rotulo: 'Motivo', tipo: 'escolha', opcoes: p.estoque.motivos_saida, obrigatorio: true },
    { k: 'detalhe', rotulo: 'Detalhe', dica: 'Ex.: função de Oxum' },
    { k: 'festa', rotulo: 'Usado na festa (opcional)', tipo: 'lista', opcoes: festasRecentes },
  ]
  const festaId = (nome: unknown) => festas.find((f) => f.nome === nome)?.id ?? null

  return (
    <>
      {acabando.length > 0 && (
        <div className="my-2 rounded-[14px] bg-marrom px-3.5 py-3 text-[#fff3ea]">
          <b className="text-pessego">{acabando.length} {acabando.length > 1 ? 'itens acabando' : 'item acabando'}</b>
          <div className="mt-2 flex flex-wrap gap-2">
            <a className={`inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={`https://wa.me/?text=${encodeURIComponent(textoCompras)}`} target="_blank" rel="noopener">
              Enviar lista de compras
            </a>
            <button className={`rounded-[10px] border border-pessego text-[#fff3ea] ${pequeno}`} onClick={() => setSoFalta(!soFalta)}>
              {soFalta ? 'Ver todos' : 'Ver só os que faltam'}
            </button>
          </div>
        </div>
      )}

      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Valor guardado no estoque</div>
            <div className="font-titulo text-2xl font-bold">{reais(valorGuardado)}</div>
          </div>
          <div>
            <div className="text-sm text-suave">Usado em {MESES[+mes.slice(5) - 1].toLowerCase()}</div>
            <div className="font-titulo text-2xl font-bold text-erro">{reais(usadoMes)}</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Botao edita className={pequeno} onClick={() => setEditando('novo')}>+ Item</Botao>
          <Botao edita variante="leve" className={pequeno} onClick={() => setImportando(true)}>Importar</Botao>
          <Botao edita variante="leve" className={pequeno} onClick={() => setGerenciar(true)}>Almoxarifados</Botao>
        </div>
      </Card>

      <div className="my-2 flex flex-wrap gap-1.5">
        <Botao variante={filtro ? 'leve' : 'cheio'} className="min-h-8 px-2.5 py-1 text-sm" onClick={() => setFiltro('')}>Todos ({itens.length})</Botao>
        {almox.map((a) => {
          const n = itens.filter((i) => i.almox_id === a.id)
          return (
            <Botao key={a.id} variante={filtro === a.id ? 'cheio' : 'leve'} className="min-h-8 px-2.5 py-1 text-sm" onClick={() => setFiltro(filtro === a.id ? '' : a.id)}>
              {a.nome} ({n.length}){n.some(baixo) && <span className="text-erro"> ●</span>}
            </Botao>
          )
        })}
        {itens.some((i) => !i.almox_id) && (
          <Botao variante={filtro === '_' ? 'cheio' : 'leve'} className="min-h-8 px-2.5 py-1 text-sm" onClick={() => setFiltro('_')}>Sem almoxarifado</Botao>
        )}
      </div>

      <input
        type="search"
        placeholder="Buscar item, lugar ou almoxarifado"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="my-1 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base"
      />

      {!lista.length && <Card className="py-6 text-center text-suave">{itens.length ? 'Nenhum item encontrado.' : 'Cadastre velas, bebidas, grãos, louças, tecidos e tudo o que a casa guarda.'}</Card>}
      {lista.length > 0 && (
        <Tabela cols={COLS_ITEM} cab={['Item', 'Almoxarifado', 'Valor', 'Nível', 'Quantidade']}>
          {lista.map((i) => {
            const lw = baixo(i)
            const pct = i.minimo ? Math.min(100, Math.round((Number(i.qtd) / (Number(i.minimo) * 3)) * 100)) : 100
            const total = i.valor ? Math.max(0, Number(i.qtd)) * Number(i.valor) : null
            return (
              <Linha key={i.id} cols={COLS_ITEM}>
                <button className="min-w-0 flex-1 text-left" onClick={() => setEditando(i)}>
                  <div className="font-bold">{i.nome}</div>
                  <div className="text-sm text-suave lg:hidden">
                    {[!filtro && nomeAlmox(i.almox_id), i.minimo != null && `mín. ${fq(i.minimo)}`, total != null && reais(total)].filter(Boolean).join(' · ')}
                  </div>
                  <div className="hidden text-sm text-suave lg:block">{[i.categoria, i.minimo != null && `mínimo ${fq(i.minimo)}`].filter(Boolean).join(' · ')}</div>
                </button>
                <div className="hidden min-w-0 text-sm lg:block">
                  {nomeAlmox(i.almox_id) || <span className="text-suave">—</span>}
                  {i.local && <div className="text-suave">{i.local}</div>}
                </div>
                <div className="hidden text-sm lg:block">
                  {i.valor ? <><div>{reais(i.valor)} / {i.unidade}</div><b>{reais(total ?? 0)}</b></> : <span className="text-suave">—</span>}
                </div>
                <div className="hidden lg:block">
                  {i.minimo != null && (
                    <div className="h-2 overflow-hidden rounded-md bg-borda">
                      <i className={`block h-full ${lw ? 'bg-erro' : 'bg-cobre'}`} style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center justify-end gap-1.5">
                  <Botao edita variante="leve" className="min-h-8 w-8 px-0 py-0 text-base rounded-lg" aria-label={`Saída de ${i.nome}`} onClick={() => setMov({ item: i, tipo: 'saida' })}>−</Botao>
                  <div className="min-w-[3ch] text-center">
                    <div className={`font-titulo text-lg leading-tight font-bold ${lw ? 'text-erro' : ''}`}>{fq(i.qtd)}</div>
                    <div className="text-[11px] leading-none text-suave">{i.unidade}</div>
                  </div>
                  <Botao edita variante="leve" className="min-h-8 w-8 px-0 py-0 text-base rounded-lg" aria-label={`Entrada de ${i.nome}`} onClick={() => setMov({ item: i, tipo: 'entrada' })}>+</Botao>
                </div>
              </Linha>
            )
          })}
        </Tabela>
      )}

      {editando && (
        <Formulario
          titulo={editando === 'novo' ? 'Novo item no estoque' : editando.nome}
          campos={campos}
          inicial={
            editando === 'novo'
              ? { unidade: 'un', qtd: '0', almox_nome: filtro && filtro !== '_' ? nomeAlmox(filtro) : '' }
              : { ...editando, qtd: fq(editando.qtd), minimo: editando.minimo == null ? '' : fq(editando.minimo), valor: editando.valor == null ? '' : String(editando.valor).replace('.', ','), almox_nome: nomeAlmox(editando.almox_id) }
          }
          onSalvar={(v) => salvar.mutateAsync({ item: editando === 'novo' ? undefined : editando, dados: itemParaBanco(v, almox), almox })}
          onExcluir={editando === 'novo' ? undefined : () => excluir.mutateAsync(editando.id)}
          onFechar={() => setEditando(null)}
        />
      )}

      {mov && (
        <Formulario
          titulo={`${mov.tipo === 'entrada' ? 'Entrada' : 'Saída'} de ${mov.item.nome}`}
          campos={mov.tipo === 'entrada' ? camposEntrada : camposSaida}
          inicial={{ qtd: '1', data: hoje(), valor_unit: mov.item.valor == null ? '' : String(mov.item.valor).replace('.', ',') }}
          onSalvar={(v) =>
            movimentar.mutateAsync({
              item: mov.item,
              tipo: mov.tipo,
              qtd: Number(v.qtd) || 0,
              data: String(v.data),
              motivo: mov.tipo === 'saida' ? [v.motivo, v.detalhe].filter(Boolean).join(' — ') : ((v.motivo as string) ?? null),
              valor_unit: (v.valor_unit as number) ?? null,
              festa_id: festaId(v.festa),
              lancarGasto: !!v.gasto,
            })
          }
          onFechar={() => setMov(null)}
        />
      )}

      {importando && (
        <Importador titulo="Importar itens do estoque" entidade="itens" campos={campos} onImportar={(linhas) => importar.mutateAsync(linhas.map((v) => itemParaBanco(v, almox)))} onFechar={() => setImportando(false)} />
      )}

      {gerenciar && <GerenciarAlmox onFechar={() => setGerenciar(false)} />}
    </>
  )
}

function GerenciarAlmox({ onFechar }: { onFechar: () => void }) {
  const { data: almox = [] } = useAlmox()
  const salvar = useSalvarAlmox()
  const [texto, setTexto] = useState(almox.map((a) => a.nome).join('\n'))
  return (
    <Folha titulo="Almoxarifados" onFechar={onFechar}>
      <p className="mt-0 text-sm text-suave">Um por linha, na ordem em que devem aparecer. Para renomear, edite o nome na mesma linha. Apagar uma linha deixa os itens dela "sem almoxarifado".</p>
      <textarea rows={14} value={texto} onChange={(e) => setTexto(e.target.value)} className="block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2 text-base" />
      <div className="mt-2 flex gap-2">
        <Botao
          disabled={salvar.isPending}
          onClick={async () => {
            await salvar.mutateAsync({ atuais: almox, nomes: texto.split('\n') })
            onFechar()
          }}
        >
          Salvar
        </Botao>
        <Botao variante="leve" onClick={onFechar}>Cancelar</Botao>
      </div>
    </Folha>
  )
}

function Movimentacoes() {
  const { data: movs = [], isLoading } = useMovimentos()
  const { data: itens = [] } = useItens()
  const { data: festas = [] } = useFestas()
  const desfazer = useDesfazerMovimento()
  const edita = useEdita()
  if (isLoading) return <Card className="text-suave">Carregando…</Card>
  const nomeItem = (id: string) => itens.find((i) => i.id === id)
  return (
    <>
      <Titulo>Últimas movimentações</Titulo>
      {!movs.length && <Card className="text-center text-suave">Nenhuma movimentação ainda.</Card>}
      <Card>
        {movs.slice(0, 80).map((m) => {
          const it = nomeItem(m.item_id)
          const festa = festas.find((f) => f.id === m.festa_id)
          return (
            <div key={m.id} className="flex items-start justify-between gap-2 border-b border-borda py-1.5 last:border-0">
              <div>
                <span className={`font-bold ${m.tipo === 'entrada' ? 'text-ok' : m.tipo === 'saida' ? 'text-erro' : ''}`}>
                  {m.tipo === 'entrada' ? '+' : m.tipo === 'saida' ? '−' : '⇄ '}
                  {m.tipo !== 'transferencia' && fq(m.qtd)}
                </span>{' '}
                {it?.nome ?? 'item removido'}
                <div className="text-sm text-suave">
                  {[m.motivo, festa && `festa: ${festa.nome}`, m.valor_unit && m.tipo !== 'transferencia' ? reais(Number(m.valor_unit) * Number(m.qtd)) : ''].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-sm text-suave">{ddmm(m.data)}</span>
                {edita && m.tipo !== 'transferencia' && (
                  <button
                    className="text-lg text-suave"
                    aria-label="Desfazer movimentação"
                    onClick={async () => (await confirmar({ titulo: 'Desfazer esta movimentação?', texto: 'A quantidade do item volta ao que era antes.', botao: 'Desfazer', perigo: true })) && desfazer.mutate(m.id)}
                  >
                    ↺
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </Card>
    </>
  )
}

function Relatorios() {
  const { data: itens = [] } = useItens()
  const { data: almox = [] } = useAlmox()
  const ruptura = itens.filter(baixo).sort((a, b) => Number(a.qtd) / Math.max(1, Number(a.minimo)) - Number(b.qtd) / Math.max(1, Number(b.minimo)))
  const porAlmox = [...almox.map((a) => ({ nome: a.nome, lista: itens.filter((i) => i.almox_id === a.id) })), { nome: 'Sem almoxarifado', lista: itens.filter((i) => !i.almox_id) }]
    .filter((x) => x.lista.length)
    .map((x) => ({ nome: x.nome, n: x.lista.length, valor: x.lista.reduce((s, i) => s + Math.max(0, Number(i.qtd)) * Number(i.valor ?? 0), 0) }))
  const total = porAlmox.reduce((s, x) => s + x.valor, 0)
  const porValor = [...itens].map((i) => ({ i, v: Math.max(0, Number(i.qtd)) * Number(i.valor ?? 0) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 15)

  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-x-6">
      <div>
        <Titulo>Risco de ruptura <span className="text-suave">({ruptura.length})</span></Titulo>
        <Card>
          {ruptura.length ? (
            ruptura.map((i) => (
              <div key={i.id} className="flex justify-between border-b border-borda py-1.5 last:border-0">
                <span>{i.nome}</span>
                <b className="text-erro">{fq(i.qtd)} de {fq(i.minimo)} {i.unidade}</b>
              </div>
            ))
          ) : (
            <span className="text-suave">Nenhum item abaixo do mínimo.</span>
          )}
        </Card>
      </div>
      <div>
        <Titulo>Valor por almoxarifado</Titulo>
        <Card>
          {porAlmox.map((x) => (
            <div key={x.nome} className="flex justify-between border-b border-borda py-1.5 last:border-0">
              <span>{x.nome} <span className="text-sm text-suave">({x.n})</span></span>
              <b>{reais(x.valor)}</b>
            </div>
          ))}
          <div className="flex justify-between pt-1.5"><b>Total</b><b>{reais(total)}</b></div>
        </Card>
        <Titulo>Itens de maior valor guardado</Titulo>
        <Card>
          {porValor.length ? (
            porValor.map(({ i, v }) => (
              <div key={i.id} className="flex justify-between border-b border-borda py-1.5 last:border-0">
                <span>{i.nome} <span className="text-sm text-suave">({fq(i.qtd)} {i.unidade})</span></span>
                <b>{reais(v)}</b>
              </div>
            ))
          ) : (
            <span className="text-suave">Preencha o valor de cada unidade nos itens para ver este relatório.</span>
          )}
        </Card>
        <p className="text-xs text-suave">Valores calculados com o último preço de cada item. Atualizado em {br(hoje())}.</p>
      </div>
    </div>
  )
}

function addDias(d: string, k: number) {
  const x = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + k)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
