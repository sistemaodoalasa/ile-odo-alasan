import { useMemo, useState } from 'react'
import { anosDesde, br } from '../../lib/datas'
import { ativo, linkWhats, useFilhos } from '../../lib/filhos'
import { reais } from '../../lib/financas'
import {
  camposCliente, clienteParaBanco, soDigitos, useClientes, useExcluirCliente, useImportarClientes, useJogos, useSalvarCliente, type Cliente,
} from '../../lib/buzios'
import Formulario from '../../componentes/Formulario'
import Importador from '../../componentes/Importador'
import { Botao, Card, Pill, Titulo, Linha, Tabela } from '../../componentes/ui'
import FormJogo from './FormJogo'
import ListaJogos from './ListaJogos'
import { Somatoria } from './FichaJogo'

const COLS_CLI = 'lg:grid-cols-[minmax(0,2fr)_9rem_minmax(0,1fr)_6rem_7rem]'

export default function Clientes({ abrir }: { abrir?: string }) {
  const { data: clientes = [], isLoading } = useClientes()
  const { data: jogos = [] } = useJogos()
  const { data: filhos = [] } = useFilhos()
  const salvar = useSalvarCliente()
  const importar = useImportarClientes()
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<string | null>(abrir ?? null)
  const [novo, setNovo] = useState(false)
  const [importando, setImportando] = useState(false)

  const campos = useMemo(() => camposCliente(filhos.filter((f) => ativo(f)).map((f) => f.nome)), [filhos])

  if (aberto) return <FichaCliente id={aberto} onVoltar={() => setAberto(null)} />

  const q = busca.trim().toLowerCase()
  const dq = soDigitos(q)
  const lista = clientes.filter((c) => !q || c.nome.toLowerCase().includes(q) || (c.orixa ?? '').toLowerCase().includes(q) || (dq.length >= 3 && soDigitos(c.tel).includes(dq)))

  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-2">
        <Titulo>Clientes <span className="text-suave">({clientes.length})</span></Titulo>
        <div className="flex gap-2">
          <Botao edita variante="leve" onClick={() => setImportando(true)}>Importar</Botao>
          <Botao edita onClick={() => setNovo(true)}>+ Cliente</Botao>
        </div>
      </div>
      <input
        type="search"
        placeholder="Buscar por nome, WhatsApp ou orixá"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="my-1 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base"
      />
      {isLoading && <Card className="text-suave">Carregando…</Card>}
      {!isLoading && !lista.length && (
        <Card className="py-6 text-center text-suave">{clientes.length ? 'Ninguém encontrado.' : 'Os clientes aparecem aqui quando você marca o primeiro jogo.'}</Card>
      )}
      {lista.length > 0 && (
      <Tabela cols={COLS_CLI} cab={['Nome', 'WhatsApp', 'Orixá', 'Jogos', 'Último jogo']}>
      {lista.map((c) => {
        const cs = jogos.filter((j) => j.cliente_id === c.id)
        const ult = cs.map((j) => j.data ?? '').sort().pop()
        return (
          <Linha key={c.id} cols={COLS_CLI} onClick={() => setAberto(c.id)}>
            <div className="min-w-0 flex-1">
              <div className="font-bold">{c.nome}</div>
              <div className="text-sm text-suave lg:hidden">{[c.tel, c.orixa, ult && `último: ${br(ult)}`].filter(Boolean).join(' · ')}</div>
            </div>
            <div className="hidden text-sm lg:block">{c.tel || <span className="text-suave">—</span>}</div>
            <div className="hidden text-sm lg:block">{c.orixa || <span className="text-suave">—</span>}</div>
            <div className="shrink-0"><Pill>{cs.length} {cs.length === 1 ? 'jogo' : 'jogos'}</Pill></div>
            <div className="hidden text-sm lg:block">{ult ? br(ult) : <span className="text-suave">—</span>}</div>
          </Linha>
        )
      })}
      </Tabela>
      )}

      {novo && (
        <Formulario titulo="Novo cliente" campos={campos} onSalvar={(v) => salvar.mutateAsync({ dados: clienteParaBanco(v, filhos) })} onFechar={() => setNovo(false)} />
      )}
      {importando && (
        <Importador
          titulo="Importar clientes"
          entidade="clientes"
          campos={campos}
          onImportar={(linhas) => importar.mutateAsync(linhas.map((v) => clienteParaBanco(v, filhos)))}
          onFechar={() => setImportando(false)}
        />
      )}
    </>
  )
}

export function FichaCliente({ id, onVoltar }: { id: string; onVoltar: () => void }) {
  const { data: clientes = [] } = useClientes()
  const { data: jogos = [] } = useJogos()
  const { data: filhos = [] } = useFilhos()
  const salvar = useSalvarCliente()
  const excluir = useExcluirCliente()
  const [editando, setEditando] = useState(false)
  const [novoJogo, setNovoJogo] = useState(false)
  const campos = useMemo(() => camposCliente(filhos.filter((f) => ativo(f)).map((f) => f.nome)), [filhos])

  const c = clientes.find((x) => x.id === id)
  if (!c) return <Card className="mt-4 text-suave">Carregando…</Card>

  const cs = jogos.filter((j) => j.cliente_id === c.id).sort((a, b) => (b.data ?? '9').localeCompare(a.data ?? '9'))
  const pago = cs.filter((j) => j.pago).reduce((s, j) => s + Number(j.valor), 0)
  const indicou = filhos.find((f) => f.id === c.indicado_por)
  const idade = anosDesde(c.nasc)

  return (
    <>
      <Botao variante="leve" className="mt-3 min-h-9 py-1.5 text-sm" onClick={onVoltar}>‹ Voltar</Botao>
      <Card>
        <div className="font-titulo text-2xl font-bold">{c.nome}</div>
        <div className="text-sm text-suave">
          {[c.orixa && `Orixá no jogo: ${c.orixa}`, c.nasc && `🎂 ${br(c.nasc)}${idade != null ? ` (${idade} anos)` : ''}`, indicou ? `Indicado por ${indicou.nome}` : c.como_conheceu && `Conheceu: ${c.como_conheceu}`]
            .filter(Boolean)
            .join(' · ')}
        </div>
        {c.obs && <div className="mt-1.5 whitespace-pre-wrap">{c.obs}</div>}
        <div className="mt-1.5 text-sm text-suave">{cs.length} {cs.length === 1 ? 'consulta' : 'consultas'} · {reais(pago)} pagos</div>
        {c.nasc && <div className="mt-2"><Somatoria nasc={c.nasc} /></div>}
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Botao edita className="min-h-9 py-1.5 text-sm" onClick={() => setNovoJogo(true)}>+ Jogo</Botao>
          <Botao variante="leve" className="min-h-9 py-1.5 text-sm" onClick={() => setEditando(true)}>Ver cadastro</Botao>
          {c.tel && (
            <a className="inline-flex min-h-9 items-center rounded-[10px] bg-[#25d366] px-3 text-sm font-bold text-[#0b2914]" href={linkWhats(c.tel, `Axé, ${c.nome.split(' ')[0]}!`)} target="_blank" rel="noopener">
              WhatsApp
            </a>
          )}
        </div>
      </Card>

      <Titulo>Histórico de jogos</Titulo>
      {cs.length ? <ListaJogos jogos={cs} mostrarNome={false} /> : <Card className="text-center text-suave">Nenhuma consulta ainda.</Card>}

      {editando && (
        <Formulario
          titulo={`Editar ${c.nome}`}
          campos={campos}
          inicial={{ ...c, indicado_nome: indicou?.nome ?? '' } as Cliente & { indicado_nome: string }}
          onSalvar={(v) => salvar.mutateAsync({ id: c.id, dados: clienteParaBanco(v, filhos) })}
          onExcluir={async () => {
            await excluir.mutateAsync(c.id)
            onVoltar()
          }}
          onFechar={() => setEditando(false)}
        />
      )}
      {novoJogo && <FormJogo inicial={{ pasta: 'Cliente', nome: c.nome }} onFechar={() => setNovoJogo(false)} />}
    </>
  )
}
