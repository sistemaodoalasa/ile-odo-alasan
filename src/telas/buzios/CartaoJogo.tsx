import { useEdita } from '../../lib/permissoes'
import { br, hoje } from '../../lib/datas'
import { linkWhats } from '../../lib/filhos'
import { reais } from '../../lib/financas'
import { somatoria, useAtualizarJogo, type Jogo } from '../../lib/buzios'
import { Botao, Linha, MINI, Pill, WHATS_MINI } from '../../componentes/ui'

export const COLS_JOGO = 'lg:grid-cols-[6rem_minmax(0,1.4fr)_minmax(0,2fr)_6.5rem_6.5rem_minmax(0,1.9fr)]'
export const COLS_JOGO_SEM_NOME = 'lg:grid-cols-[6rem_minmax(0,2.6fr)_6.5rem_6.5rem_minmax(0,1.9fr)]'

type Props = {
  j: Jogo
  nome: string
  tel: string | null
  ehFilho: boolean
  mostrarNome?: boolean
  onEditar: () => void
  onFicha: () => void
}

export default function CartaoJogo({ j, nome, tel, ehFilho, mostrarNome = true, onEditar, onFicha }: Props) {
  const atualizar = useAtualizarJogo()
  const pagar = useAtualizarJogo('Pagamento atualizado')
  const edita = useEdita()
  const t = hoje()
  const s = somatoria(j.nasc)
  const tom = j.situacao === 'Realizado' ? 'ok' : j.situacao === 'Marcado' || j.situacao === 'Na fila' ? undefined : 'erro'
  const msg = `Axé, ${nome.split(' ')[0]}! Confirmando seu jogo de búzios no Ilé Odò Àlasán Àse Ògòdó em ${br(j.data)}${j.hora ? ` às ${j.hora.slice(0, 5)}` : ''}.`

  return (
    <Linha cols={mostrarNome ? COLS_JOGO : COLS_JOGO_SEM_NOME}>
      <button className="min-w-0 flex-1 text-left lg:contents" onClick={onEditar}>
        <div className="text-sm lg:self-center">
          <span className="hidden lg:inline">{j.data ? br(j.data) : <span className="text-suave">Na fila</span>}</span>
          {j.hora && <span className="hidden text-suave lg:block">{j.hora.slice(0, 5)}</span>}
          <div className="font-bold lg:hidden">
            {mostrarNome ? nome : j.data ? br(j.data) : 'Na fila'}
            {j.hora && ` · ${j.hora.slice(0, 5)}`}
          </div>
          <div className="text-sm text-suave lg:hidden">
            {[mostrarNome && (j.data ? br(j.data) : 'sem data'), reais(j.valor), j.retorno && `retorno ${br(j.retorno)}`].filter(Boolean).join(' · ')}
          </div>
          {j.disse && <div className="line-clamp-1 text-sm lg:hidden">{j.disse}</div>}
        </div>
        {mostrarNome && (
          <div className="hidden min-w-0 lg:block">
            <div className="font-bold">{nome}</div>
            <div className="text-xs text-suave">{ehFilho ? 'filho de santo' : 'cliente'}</div>
          </div>
        )}
        <div className="hidden min-w-0 text-sm text-suave lg:block">
          {j.disse ? <span className="line-clamp-2">{j.disse}</span> : '—'}
          {j.ebo && <div className="line-clamp-1"><b>Indicado:</b> {j.ebo}{j.ebo_valor ? ` — ${reais(j.ebo_valor)}` : ''}</div>}
        </div>
        <div className="hidden text-sm lg:block">
          {reais(j.valor)}
          {j.retorno && <div className="text-xs text-suave">retorno {br(j.retorno)}</div>}
        </div>
      </button>
      <div className="shrink-0 lg:self-center">
        <Pill tom={tom}>{j.situacao}</Pill>
      </div>
      <div className="flex basis-full flex-wrap gap-1.5 lg:basis-auto lg:justify-end">
        <Botao className={MINI} onClick={onFicha}>Ficha{s ? ` · ${s.l} | ${s.r}` : ''}</Botao>
        {j.situacao === 'Marcado' && j.data && j.data <= t && (
          <Botao edita variante="leve" className={MINI} disabled={atualizar.isPending} onClick={() => atualizar.mutate({ id: j.id, dados: { situacao: 'Realizado' } })}>
            Realizado
          </Botao>
        )}
        {Number(j.valor) > 0 && (
          <Botao
            variante={j.pago ? 'cheio' : 'leve'}
            className={`${MINI} ${j.pago ? 'bg-ok' : ''}`}
            disabled={pagar.isPending || !edita}
            onClick={() => pagar.mutate({ id: j.id, dados: { pago: !j.pago } })}
          >
            {j.pago ? `✓ Pago${j.forma ? ` · ${j.forma}` : ''}` : 'Não pago'}
          </Botao>
        )}
        {j.situacao === 'Marcado' && j.data && j.data >= t && tel && (
          <a className={WHATS_MINI} href={linkWhats(tel, msg)} target="_blank" rel="noopener">
            Confirmar
          </a>
        )}
      </div>
    </Linha>
  )
}
