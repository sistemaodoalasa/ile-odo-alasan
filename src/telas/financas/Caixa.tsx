import { useState } from 'react'
import type { Campo } from '../../lib/campos'
import { mensagemErro, numero } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { addMes, br, hoje, mesAtual, nomeMes } from '../../lib/datas'
import { ativo, useFilhos } from '../../lib/filhos'
import {
  reais, resumoMes, saldoAte, saldoProjetado, useCompras, useContasFixas, useExcluirCompra,
  useExcluirLancamento, useLancamentos, useMensalidades, useSalvarCompra, useSalvarLancamento, type Lancamento,
} from '../../lib/financas'
import { confirmar } from '../../lib/avisos'
import Folha from '../../componentes/Folha'
import Formulario from '../../componentes/Formulario'
import { Botao, Card, Pill, Titulo, Linha, Tabela } from '../../componentes/ui'

const COLS_LANC = 'lg:grid-cols-[6.5rem_minmax(0,2.5fr)_minmax(0,1.3fr)_8rem]'
const pequeno = 'min-h-9 py-1.5 px-3 text-sm'
const ORIGEM: Record<string, string> = {
  mensalidade: 'Vem de Mensalidades. Para desfazer, use a aba Mensalidades.',
  conta_fixa: 'Vem de Contas fixas. Para desfazer, use a aba Contas fixas.',
  compra_filho: 'Vem de uma compra paga por filho. Para desfazer, exclua a compra na lista abaixo.',
  festa: 'Contribuição de festa. Para desfazer, abra a festa no módulo Festas.',
  festa_custo: 'Custo de festa. Para desfazer, abra a festa no módulo Festas.',
  jogo: 'Vem de um jogo de búzios. Para desfazer, abra o jogo no módulo Búzios.',
}

export default function Caixa({ mes }: { mes: string }) {
  const { data: p } = useParametros()
  const { data: ls = [], isLoading } = useLancamentos()
  const { data: ms = [] } = useMensalidades()
  const { data: contas = [] } = useContasFixas()
  const { data: compras = [] } = useCompras()
  const { data: filhos = [] } = useFilhos()
  const salvar = useSalvarLancamento()
  const excluir = useExcluirLancamento()
  const excluirCompra = useExcluirCompra()

  const [form, setForm] = useState<'gasto' | 'entrada' | 'compra' | null>(null)
  const [aberto, setAberto] = useState<Lancamento | null>(null)
  const [horizonte, setHorizonte] = useState<number | null>(null)

  if (!p || isLoading) return <Card className="text-suave">Carregando…</Card>

  const inicial = Number(p.financas.saldo_inicial) || 0
  const atual = saldoAte(ls, inicial, hoje())
  const meses = horizonte ?? (Number(p.financas.meses_projecao) || 12)
  const ate = addMes(mesAtual(), Math.max(0, meses - 1))
  const proj = saldoProjetado({ ls, ms, contas, filhos, par: p, ate })
  const r = resumoMes(ls, inicial, mes)
  const comprasMes = compras.filter((c) => c.data.slice(0, 7) === mes)
  const nomeFilho = (id: string | null) => filhos.find((f) => f.id === id)?.nome ?? ''

  const camposGasto: Campo[] = [
    { k: 'descricao', rotulo: 'O que foi', obrigatorio: true },
    { k: 'categoria', rotulo: 'Categoria', tipo: 'escolha', opcoes: p.financas.categorias_gasto, obrigatorio: true },
    { k: 'valor', rotulo: 'Valor total (R$)', tipo: 'numero', obrigatorio: true },
    { k: 'data', rotulo: 'Data (da 1ª parcela)', tipo: 'data', obrigatorio: true },
    { k: 'parcelas', rotulo: 'Parcelas', tipo: 'numero', dica: '1 = à vista. Com mais de 1, uma saída por mês.' },
  ]
  const camposEntrada: Campo[] = [
    { k: 'categoria', rotulo: 'Tipo', tipo: 'escolha', opcoes: ['Doação', 'Outra entrada'], obrigatorio: true },
    { k: 'descricao', rotulo: 'De quem / referente a', obrigatorio: true },
    { k: 'filho', rotulo: 'Filho(a), se for de um filho', tipo: 'lista', opcoes: filhos.filter((f) => ativo(f)).map((f) => f.nome) },
    { k: 'valor', rotulo: 'Valor (R$)', tipo: 'numero', obrigatorio: true },
    { k: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
  ]

  return (
    <>
      <Card>
        <div className="text-sm text-suave">Em caixa hoje</div>
        <div className={`font-titulo text-[32px] font-bold ${atual < 0 ? 'text-erro' : ''}`}>{reais(atual)}</div>
        <div className="mt-2 border-t border-borda pt-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm text-suave">Projetado para o fim de {nomeMes(ate)}</span>
            <select
              value={meses}
              onChange={(e) => setHorizonte(+e.target.value)}
              className="rounded-lg border border-borda bg-fundo px-2 py-1 text-sm"
              aria-label="Meses da projeção"
            >
              {[1, 3, 6, 12, 24].map((n) => <option key={n} value={n}>{n} {n > 1 ? 'meses' : 'mês'}</option>)}
            </select>
          </div>
          <div className={`font-titulo text-2xl font-bold ${proj.total < 0 ? 'text-erro' : ''}`}>{reais(proj.total)}</div>
          <div className="text-xs text-suave">
            Lançado até lá {reais(proj.base)} · + mensalidades a receber {reais(proj.mensal)} · − contas fixas a pagar {reais(proj.fixas)}
          </div>
        </div>
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Entrou no mês</div>
            <div className="font-bold text-ok">{reais(r.te)}</div>
          </div>
          <div>
            <div className="text-sm text-suave">Saiu no mês</div>
            <div className="font-bold text-erro">{reais(r.ts)}</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <Botao edita className={pequeno} onClick={() => setForm('gasto')}>+ Gasto</Botao>
          <Botao edita variante="leve" className={pequeno} onClick={() => setForm('entrada')}>+ Entrada / doação</Botao>
          <Botao edita variante="leve" className={pequeno} onClick={() => setForm('compra')}>+ Compra paga por filho</Botao>
        </div>
      </Card>

      <Titulo>Lançamentos de {nomeMes(mes)}</Titulo>
      {r.lancamentos.length ? (
        <Tabela cols={COLS_LANC} cab={['Data', 'Descrição', 'Categoria', <span className="block text-right">Valor</span>]}>
          {[...r.lancamentos].sort((a, b) => b.data.localeCompare(a.data)).map((l) => (
            <Linha key={l.id} cols={COLS_LANC} onClick={() => setAberto(l)}>
              <div className="hidden text-sm lg:block">{br(l.data)}{l.data > hoje() && <div className="text-xs text-suave">futuro</div>}</div>
              <div className="min-w-0 flex-1">
                <div>{l.descricao}</div>
                <div className="text-sm text-suave lg:hidden">{l.categoria} · {br(l.data)}{l.data > hoje() ? ' · futuro' : ''}</div>
              </div>
              <div className="hidden text-sm text-suave lg:block">{l.categoria}</div>
              <b className={`shrink-0 text-right ${l.tipo === 'entrada' ? 'text-ok' : 'text-erro'}`}>{l.tipo === 'entrada' ? '+' : '−'} {reais(l.valor)}</b>
            </Linha>
          ))}
        </Tabela>
      ) : (
        <Card className="text-center text-suave">Nenhum lançamento neste mês.</Card>
      )}

      {comprasMes.length > 0 && (
        <>
          <Titulo>Compras pagas por filhos</Titulo>
          {comprasMes.map((c) => (
            <Card key={c.id}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold">{c.descricao}</div>
                  <div className="text-sm text-suave">{c.categoria} · {br(c.data)}</div>
                </div>
                <Pill>{c.forma === 2 ? 'Entrou no caixa' : 'Fora do caixa'}</Pill>
              </div>
              <div className="mt-1 text-sm">
                {c.partes.map((pt) => `${nomeFilho(pt.filho_id).split(' ')[0]}: ${reais(pt.valor)}`).join(' · ')}
              </div>
              <Botao
                edita
                variante="leve"
                className={`mt-2 ${pequeno}`}
                onClick={async () => (await confirmar({ titulo: 'Excluir esta compra?', texto: `"${c.descricao}" e os lançamentos dela saem do caixa.`, botao: 'Excluir', perigo: true })) && excluirCompra.mutate(c.id)}
              >
                Excluir
              </Botao>
            </Card>
          ))}
        </>
      )}

      {form === 'gasto' && (
        <Formulario
          titulo="Novo gasto"
          campos={camposGasto}
          inicial={{ data: hoje(), parcelas: '1' }}
          onSalvar={(v) => salvar.mutateAsync({ tipo: 'saida', origem: 'gasto', dados: v, parcelas: Number(v.parcelas) || 1 })}
          onFechar={() => setForm(null)}
        />
      )}
      {form === 'entrada' && (
        <Formulario
          titulo="Nova entrada"
          campos={camposEntrada}
          inicial={{ categoria: 'Doação', data: hoje() }}
          onSalvar={(v) => {
            const filho = filhos.find((f) => f.nome === v.filho)
            return salvar.mutateAsync({
              tipo: 'entrada',
              origem: v.categoria === 'Doação' ? 'doacao' : 'avulso',
              dados: { descricao: v.descricao, categoria: v.categoria, valor: v.valor, data: v.data, filho_id: filho?.id ?? null },
            })
          }}
          onFechar={() => setForm(null)}
        />
      )}
      {form === 'compra' && <FormCompra categorias={p.financas.categorias_gasto} onFechar={() => setForm(null)} />}

      {aberto && (
        <Folha titulo="Lançamento" onFechar={() => setAberto(null)}>
          <div className="font-bold">{aberto.descricao}</div>
          <div className="text-suave">{aberto.categoria} · {br(aberto.data)}</div>
          <div className={`my-2 font-titulo text-2xl font-bold ${aberto.tipo === 'entrada' ? 'text-ok' : 'text-erro'}`}>
            {aberto.tipo === 'entrada' ? '+' : '−'} {reais(aberto.valor)}
          </div>
          {ORIGEM[aberto.origem] ? (
            <p className="text-sm text-suave">{ORIGEM[aberto.origem]}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Botao
                edita
                className="bg-erro"
                onClick={async () => {
                  if (!(await confirmar({ titulo: 'Excluir este lançamento?', texto: aberto.descricao, botao: 'Excluir', perigo: true }))) return
                  await excluir.mutateAsync({ id: aberto.id })
                  setAberto(null)
                }}
              >
                Excluir este
              </Botao>
              {aberto.grupo && (
                <Botao
                  edita
                  variante="leve"
                  onClick={async () => {
                    if (!(await confirmar({ titulo: 'Excluir todas as parcelas?', texto: 'Todas as parcelas deste gasto saem do caixa, inclusive as futuras.', botao: 'Excluir todas', perigo: true }))) return
                    await excluir.mutateAsync({ id: aberto.id, grupo: aberto.grupo })
                    setAberto(null)
                  }}
                >
                  Excluir todas as parcelas
                </Botao>
              )}
            </div>
          )}
        </Folha>
      )}
    </>
  )
}

/** Compra paga por um ou mais filhos, cada um com o seu valor. */
function FormCompra({ categorias, onFechar }: { categorias: string[]; onFechar: () => void }) {
  const { data: filhos = [] } = useFilhos()
  const salvar = useSalvarCompra()
  const ativos = filhos.filter((f) => ativo(f))
  const [descricao, setDescricao] = useState('')
  const [categoria, setCategoria] = useState(categorias[0] ?? 'Outros')
  const [data, setData] = useState(hoje())
  const [forma, setForma] = useState<1 | 2>(2)
  const [partes, setPartes] = useState([{ filho_id: '', valor: '' }])
  const [erro, setErro] = useState('')

  const campo = 'mt-1 mb-2 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base'
  const total = partes.reduce((s, x) => s + (numero(x.valor) ?? 0), 0)

  async function enviar() {
    const validas = partes.filter((x) => x.filho_id && (numero(x.valor) ?? 0) > 0)
    if (!descricao.trim()) return setErro('Preencha o que foi comprado.')
    if (!validas.length) return setErro('Escolha pelo menos um filho com valor.')
    if (new Set(validas.map((x) => x.filho_id)).size !== validas.length) return setErro('O mesmo filho aparece duas vezes.')
    try {
      await salvar.mutateAsync({
        descricao: descricao.trim(), categoria, data, forma,
        partes: validas.map((x) => ({ filho_id: x.filho_id, valor: numero(x.valor) ?? 0 })),
      })
      onFechar()
    } catch (err) {
      setErro('Não foi possível salvar. ' + mensagemErro(err))
    }
  }

  return (
    <Folha titulo="Compra paga por filho(s)" onFechar={onFechar}>
      <label className="block text-sm text-suave">O que foi comprado *<input className={campo} value={descricao} onChange={(e) => setDescricao(e.target.value)} /></label>
      <label className="block text-sm text-suave">
        Categoria
        <select className={campo} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label className="block text-sm text-suave">Data<input type="date" className={campo} value={data} onChange={(e) => setData(e.target.value)} /></label>

      <div className="mb-1 text-sm text-suave">Quem pagou e quanto</div>
      {partes.map((x, i) => (
        <div key={i} className="flex items-center gap-2">
          <select
            className={`${campo} flex-1`}
            value={x.filho_id}
            onChange={(e) => setPartes(partes.map((y, j) => (j === i ? { ...y, filho_id: e.target.value } : y)))}
            aria-label="Filho"
          >
            <option value="">Escolha…</option>
            {ativos.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
          <input
            className={`${campo} w-28`}
            inputMode="decimal"
            placeholder="R$"
            value={x.valor}
            onChange={(e) => setPartes(partes.map((y, j) => (j === i ? { ...y, valor: e.target.value } : y)))}
            aria-label="Valor"
          />
          {partes.length > 1 && (
            <button className="mb-1 text-xl text-suave" aria-label="Remover" onClick={() => setPartes(partes.filter((_, j) => j !== i))}>×</button>
          )}
        </div>
      ))}
      <div className="flex items-center justify-between">
        <Botao variante="leve" className={pequeno} onClick={() => setPartes([...partes, { filho_id: '', valor: '' }])}>+ Filho</Botao>
        <b>Total {reais(total)}</b>
      </div>

      <fieldset className="mt-3 border-0 p-0">
        <legend className="text-sm text-suave">Como registrar</legend>
        <label className="my-1.5 flex gap-2">
          <input type="radio" checked={forma === 2} onChange={() => setForma(2)} />
          <span><b>Entra como doação e sai como gasto.</b> <span className="text-sm text-suave">O caixa mostra a compra, e o saldo não muda.</span></span>
        </label>
        <label className="my-1.5 flex gap-2">
          <input type="radio" checked={forma === 1} onChange={() => setForma(1)} />
          <span><b>Não mexe no caixa.</b> <span className="text-sm text-suave">Só fica registrado quem pagou.</span></span>
        </label>
      </fieldset>

      {erro && <p className="text-sm text-erro">{erro}</p>}
      <div className="mt-2 flex gap-2">
        <Botao onClick={enviar} disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Botao>
        <Botao variante="leve" onClick={onFechar}>Cancelar</Botao>
      </div>
    </Folha>
  )
}
