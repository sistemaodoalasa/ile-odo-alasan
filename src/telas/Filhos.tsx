import { useMemo, useState } from 'react'
import { useParametros } from '../lib/config'
import { anosDesde, br, ddmm } from '../lib/datas'
import {
  ativo, camposFilho, obrigacoesDe, paraBanco, proximaObrigacao,
  useFilhos, useImportarFilhos, useObrigacoesPagas, useSalvarFilho, type Filho,
} from '../lib/filhos'
import Formulario from '../componentes/Formulario'
import Importador from '../componentes/Importador'
import { Botao, Card, Grade, Pill, Titulo } from '../componentes/ui'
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

      <Grade>
        {lista.map((f) => (
          <CartaoFilho key={f.id} f={f} pagas={pagas?.get(f.id)} onAbrir={() => setAberto(f.id)} />
        ))}
      </Grade>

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

function CartaoFilho({ f, pagas, onAbrir }: { f: Filho; pagas?: Map<number, string>; onAbrir: () => void }) {
  const obs = obrigacoesDe(f, pagas)
  const prox = proximaObrigacao(obs)
  const idade = anosDesde(f.nasc)
  const santo = anosDesde(f.feitura)

  return (
    <button onClick={onAbrir} className="block w-full text-left">
      <Card>
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold">{f.nome}</span>
          {f.cargo && <Pill>{f.cargo}</Pill>}
        </div>
        {f.orunko && <div className="font-titulo text-[15px] font-bold text-marrom">{f.orunko}</div>}
        <div className="text-sm text-suave">
          {[f.orixa && `Orixá: ${f.orixa}${f.qualidade ? ` (${f.qualidade})` : ''}`, f.nasc && `🎂 ${ddmm(f.nasc)}${idade != null ? ` (${idade} anos)` : ''}`, santo != null && santo >= 0 && `${santo} ${santo === 1 ? 'ano' : 'anos'} de santo`]
            .filter(Boolean)
            .join(' · ')}
        </div>
        {obs.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {obs.map((o) => (
              <Pill key={o.anos} tom={o.paga ? 'ok' : o.atrasada ? 'erro' : undefined}>
                {o.anos} {o.anos > 1 ? 'anos' : 'ano'} {o.paga ? '✓' : o.atrasada ? '!' : ''}
              </Pill>
            ))}
          </div>
        )}
        {prox && (
          <div className="mt-1 text-sm text-suave">
            {prox.atrasada ? (
              <b className="text-erro">Obrigação de {prox.anos} {prox.anos > 1 ? 'anos' : 'ano'} atrasada (era {br(prox.data)})</b>
            ) : (
              <>Próxima obrigação: <b>{prox.anos} {prox.anos > 1 ? 'anos' : 'ano'}</b> em {br(prox.data)}</>
            )}
          </div>
        )}
      </Card>
    </button>
  )
}
