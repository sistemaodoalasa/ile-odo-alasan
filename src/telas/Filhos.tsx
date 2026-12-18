import { useMemo, useState } from 'react'
import { useParametros } from '../lib/config'
import { anosDesde, br, ddmm } from '../lib/datas'
import {
  ativo, camposFilho, obrigacoesDe, paraBanco, proximaObrigacao,
  useFilhos, useImportarFilhos, useObrigacoesPagas, useSalvarFilho, type Filho,
} from '../lib/filhos'
import Formulario from '../componentes/Formulario'
import Importador from '../componentes/Importador'
import { Botao, Card, Linha, Pill, Tabela, Titulo } from '../componentes/ui'
import FichaFilho from './FichaFilho'

export default function Filhos() {
  const { data: filhos = [], isLoading, error } = useFilhos()
  const { data: pagas } = useObrigacoesPagas()
  const { data: p } = useParametros()
  const salvar = useSalvarFilho()
  const importar = useImportarFilhos()

  const [busca, setBusca] = useState('')
  const [verSaida, setVerSaida] = useState(false)
  const [aberto, setAberto] = useState<string | null>(null)
  const [novo, setNovo] = useState(false)
  const [importando, setImportando] = useState(false)

  const campos = useMemo(() => camposFilho(p?.filhos.cargos ?? [], p?.filhos.campos_extras ?? []), [p])

  const nAtivos = filhos.filter((f) => ativo(f)).length
  const nSaida = filhos.length - nAtivos
  const q = busca.trim().toLowerCase()
  const lista = filhos
    .filter((f) => (verSaida ? !ativo(f) : ativo(f)))
    .filter((f) => !q || [f.nome, f.orunko, f.cargo, f.orixa, f.odu, f.posicao_barco].join(' ').toLowerCase().includes(q))

  if (aberto) return <FichaFilho id={aberto} onVoltar={() => setAberto(null)} />

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-2">
        <Titulo>
          Filhos da casa <span className="text-suave">({nAtivos})</span>
        </Titulo>
        <div className="flex gap-2">
          <Botao edita variante="leve" onClick={() => setImportando(true)}>Importar</Botao>
          <Botao edita onClick={() => setNovo(true)}>+ Novo</Botao>
        </div>
      </div>

      <input
        type="search"
        placeholder="Buscar por nome, orúnkọ, cargo ou orixá"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        className="my-1 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base"
      />

      {nSaida > 0 && (
        <div className="my-2 flex gap-2">
          <Botao variante={verSaida ? 'leve' : 'cheio'} className="min-h-9 py-1.5 text-sm" onClick={() => setVerSaida(false)}>Ativos</Botao>
          <Botao variante={verSaida ? 'cheio' : 'leve'} className="min-h-9 py-1.5 text-sm" onClick={() => setVerSaida(true)}>Saíram ({nSaida})</Botao>
        </div>
      )}

      {isLoading && <Card className="text-center text-suave">Carregando…</Card>}
      {error && <Card className="text-erro">Não foi possível carregar os filhos.</Card>}
      {!isLoading && !lista.length && (
        <Card className="py-6 text-center text-suave">
          {filhos.length ? 'Ninguém encontrado.' : 'Toque em + Novo ou Importar para cadastrar os filhos da casa.'}
        </Card>
      )}

      {lista.length > 0 && (
        <Tabela cols={COLS_FILHO} cab={['Nome', 'Orixá', 'Aniversário', 'Santo', 'Obrigações']}>
          {lista.map((f) => (
            <LinhaFilho key={f.id} f={f} pagas={pagas?.get(f.id)} onAbrir={() => setAberto(f.id)} />
          ))}
        </Tabela>
      )}

      {novo && (
        <Formulario
          titulo="Novo filho(a) da casa"
          campos={campos}
          onSalvar={(v) => salvar.mutateAsync({ dados: paraBanco(v) })}
          onFechar={() => setNovo(false)}
        />
      )}
      {importando && (
        <Importador
          titulo="Importar filhos"
          entidade="filhos"
          campos={campos.filter((c) => !c.k.startsWith('x_'))}
          onImportar={(linhas) => importar.mutateAsync(linhas)}
          onFechar={() => setImportando(false)}
        />
      )}
    </>
  )
}

const COLS_FILHO = 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_8rem_6rem_minmax(0,2fr)]'

function LinhaFilho({ f, pagas, onAbrir }: { f: Filho; pagas?: Map<number, string>; onAbrir: () => void }) {
  const obs = obrigacoesDe(f, pagas)
  const prox = proximaObrigacao(obs)
  const idade = anosDesde(f.nasc)
  const santo = anosDesde(f.feitura)
  const textoProx = prox ? (
    prox.atrasada ? (
      <b className="text-erro">{prox.anos} {prox.anos > 1 ? 'anos' : 'ano'} atrasada (era {br(prox.data)})</b>
    ) : (
      <>Próxima: <b>{prox.anos} {prox.anos > 1 ? 'anos' : 'ano'}</b> em {br(prox.data)}</>
    )
  ) : null

  return (
    <Linha cols={COLS_FILHO} onClick={onAbrir}>
        <div className="min-w-0 flex-1">
          <div className="font-bold">
            {f.nome} {f.cargo && <Pill>{f.cargo}</Pill>}
          </div>
          {f.orunko && <div className="font-titulo text-[15px] font-bold text-marrom">{f.orunko}</div>}
          <div className="text-sm text-suave lg:hidden">
            {[f.orixa, f.nasc && `🎂 ${ddmm(f.nasc)}`, santo != null && santo >= 0 && `${santo} ${santo === 1 ? 'ano' : 'anos'} de santo`].filter(Boolean).join(' · ')}
          </div>
          {textoProx && <div className="text-sm text-suave lg:hidden">{textoProx}</div>}
        </div>
        <div className="hidden text-sm lg:block">{f.orixa ? `${f.orixa}${f.qualidade ? ` (${f.qualidade})` : ''}` : <span className="text-suave">—</span>}</div>
        <div className="hidden text-sm lg:block">{f.nasc ? `${ddmm(f.nasc)}${idade != null ? ` · ${idade} anos` : ''}` : <span className="text-suave">—</span>}</div>
        <div className="hidden text-sm lg:block">{santo != null && santo >= 0 ? `${santo} ${santo === 1 ? 'ano' : 'anos'}` : <span className="text-suave">—</span>}</div>
        <div className="hidden text-sm lg:block">
          {obs.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {obs.map((o) => (
                <Pill key={o.anos} tom={o.paga ? 'ok' : o.atrasada ? 'erro' : undefined}>
                  {o.anos} {o.paga ? '✓' : o.atrasada ? '!' : ''}
                </Pill>
              ))}
            </div>
          )}
          {textoProx && <div className="mt-0.5 text-suave">{textoProx}</div>}
        </div>
    </Linha>
  )
}
