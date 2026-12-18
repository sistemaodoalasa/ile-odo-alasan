import { useEdita } from '../../lib/permissoes'
import { useState } from 'react'
import { br } from '../../lib/datas'
import { somatoria, useAtualizarJogo, type Jogo, type Mapa } from '../../lib/buzios'
import Folha from '../../componentes/Folha'
import { Botao } from '../../componentes/ui'

/** Ficha do jogo: data de nascimento com somatória, a cruz (4 casas), a grade (8 casas) e o que o jogo disse. */
export default function FichaJogo({ jogo, nome, onFechar }: { jogo: Jogo; nome: string; onFechar: () => void }) {
  const salvar = useAtualizarJogo('Ficha salva')
  const [nasc, setNasc] = useState(jogo.nasc ?? '')
  const [mapa, setMapa] = useState<Mapa>({ ...jogo.mapa, g: [...(jogo.mapa?.g ?? []), '', '', '', '', '', '', '', ''].slice(0, 8) })
  const [disse, setDisse] = useState(jogo.disse ?? '')

  const muda = (k: 't' | 'l' | 'r' | 'b', v: string) => setMapa((m) => ({ ...m, [k]: v.replace(/\D/g, '').slice(0, 3) }))
  const mudaG = (i: number, v: string) =>
    setMapa((m) => ({ ...m, g: (m.g ?? []).map((x, j) => (j === i ? v.replace(/\D/g, '').slice(0, 3) : x)) }))

  const edita = useEdita()

  async function guardar() {
    await salvar.mutateAsync({ id: jogo.id, dados: { nasc: nasc || null, mapa, disse: disse.trim() || null } })
    onFechar()
  }

  const casa = (valor: string | undefined, onChange: (v: string) => void, rotulo: string) => (
    <input
      aria-label={rotulo}
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={3}
      value={valor ?? ''}
      onChange={(e) => onChange(e.target.value)}
      className="h-12 w-12 rounded-full border-2 border-marrom bg-cartao text-center font-titulo text-[17px] font-bold text-tinta"
    />
  )

  return (
    <Folha titulo="Ficha do jogo" onFechar={onFechar}>
      <div className="font-titulo text-2xl font-bold">{nome}</div>
      <div className="text-suave">{jogo.data ? `Jogo em ${br(jogo.data)}` : 'Na fila de espera'}</div>

      <fieldset disabled={!edita} className="m-0 min-w-0 border-0 p-0">
      <label className="mt-3 block text-sm text-suave">
        Data de nascimento
        <input type="date" value={nasc} onChange={(e) => setNasc(e.target.value)} className="mt-1 mb-2 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base text-tinta" />
      </label>
      <Somatoria nasc={nasc} />

      <div className="my-4 flex flex-wrap items-start justify-center gap-6">
        {/* A cruz */}
        <div className="relative grid grid-cols-[repeat(3,52px)] grid-rows-[repeat(3,52px)] place-items-center">
          <div className="col-start-2 row-start-1">{casa(mapa.t, (v) => muda('t', v), 'Casa de cima')}</div>
          <div className="col-start-1 row-start-2">{casa(mapa.l, (v) => muda('l', v), 'Casa da esquerda')}</div>
          <div className="relative col-start-2 row-start-2 h-[52px] w-[52px]" aria-hidden>
            <span className="absolute top-[-8px] bottom-[-8px] left-1/2 w-0.5 bg-marrom" />
            <span className="absolute top-1/2 right-[-8px] left-[-8px] h-0.5 bg-marrom" />
          </div>
          <div className="col-start-3 row-start-2">{casa(mapa.r, (v) => muda('r', v), 'Casa da direita')}</div>
          <div className="col-start-2 row-start-3">{casa(mapa.b, (v) => muda('b', v), 'Casa de baixo')}</div>
        </div>
        {/* A grade */}
        <div className="grid grid-cols-[repeat(2,52px)] place-items-center gap-1.5">
          <div className="col-span-2 font-titulo text-[22px] font-bold text-marrom">+</div>
          {(mapa.g ?? []).map((x, i) => <div key={i}>{casa(x, (v) => mudaG(i, v), `Grade, casa ${i + 1}`)}</div>)}
        </div>
      </div>

      <label className="block text-sm text-suave">
        O que o jogo disse
        <textarea rows={5} value={disse} onChange={(e) => setDisse(e.target.value)} className="mt-1 mb-2 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base text-tinta" />
      </label>
      </fieldset>

      <div className="flex gap-2">
        <Botao edita onClick={guardar} disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar ficha'}</Botao>
        <Botao variante="leve" onClick={onFechar}>Fechar</Botao>
      </div>
    </Folha>
  )
}

export function Somatoria({ nasc }: { nasc: string | null }) {
  const s = somatoria(nasc)
  if (!s) return <div className="text-sm text-suave">Preencha a data de nascimento para ver a somatória.</div>
  const nomes = ['dia', 'mês', 'ano', 'ano']
  return (
    <div>
      <div className="inline-grid grid-cols-[auto_2px_auto_auto] items-center gap-x-2.5 gap-y-0.5 font-titulo text-[22px] font-bold">
        {s.pares.map((p, i) => (
          <div key={i} className="contents">
            <span>{p[0]}</span>
            <i className="self-stretch bg-marrom" />
            <span>{p[1]}</span>
            <em className="font-corpo text-[13px] font-normal not-italic text-suave">{nomes[i]}</em>
          </div>
        ))}
        <div className="col-span-3 h-0.5 bg-marrom" />
        <em />
        <span className="text-[28px] text-marrom">{s.l}</span>
        <i className="self-stretch bg-marrom" />
        <span className="text-[28px] text-marrom">{s.r}</span>
        <em className="font-corpo text-[13px] font-normal not-italic text-suave">
          {s.L > 16 || s.R > 16 ? `(${s.L} e ${s.R} reduzidos)` : 'soma das colunas'}
        </em>
      </div>
      <div className="text-sm text-suave">
        Soma total: {s.pares.map((p) => +p).join(' + ')} = <b>{s.T}</b>
        {s.T > 16 && <> → <b>{s.t}</b></>}
      </div>
    </div>
  )
}
