import { useEdita } from '../../lib/permissoes'
import { br, hoje } from '../../lib/datas'
import { linkWhats } from '../../lib/filhos'
import { reais } from '../../lib/financas'
import { somatoria, useAtualizarJogo, type Jogo } from '../../lib/buzios'
import { Botao, Card, Pill } from '../../componentes/ui'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'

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
    <Card>
      <button className="flex w-full items-start justify-between gap-2 text-left" onClick={onEditar}>
        <div>
          <div className="font-bold">
            {mostrarNome ? nome : j.data ? br(j.data) : 'Na fila'}
            {j.hora && ` · ${j.hora.slice(0, 5)}`}
          </div>
          <div className="text-sm text-suave">
            {[mostrarNome && (j.data ? br(j.data) : 'sem data'), reais(j.valor), j.pago && j.forma, j.retorno && `retorno ${br(j.retorno)}`].filter(Boolean).join(' · ')}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <Pill tom={tom}>{j.situacao}</Pill>
          {mostrarNome && <div className="mt-0.5 text-xs text-suave">{ehFilho ? 'filho de santo' : 'cliente'}</div>}
        </div>
      </button>

      {j.disse && <div className="mt-1.5 whitespace-pre-wrap">{j.disse}</div>}
      {j.ebo && (
        <div className="mt-1 whitespace-pre-wrap text-sm text-suave">
          <b>Indicado:</b> {j.ebo}{j.ebo_valor ? ` — ${reais(j.ebo_valor)}` : ''}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-1.5">
        <Botao className={pequeno} onClick={onFicha}>Ficha{s ? ` · ${s.l} | ${s.r}` : ''}</Botao>
        {j.situacao === 'Marcado' && j.data && j.data <= t && (
          <Botao edita variante="leve" className={pequeno} disabled={atualizar.isPending} onClick={() => atualizar.mutate({ id: j.id, dados: { situacao: 'Realizado' } })}>
            Marcar realizado
          </Botao>
        )}
        {Number(j.valor) > 0 && (
          <Botao
            variante={j.pago ? 'cheio' : 'leve'}
            className={`${pequeno} ${j.pago ? 'bg-ok' : ''}`}
            disabled={pagar.isPending || !edita}
            onClick={() => pagar.mutate({ id: j.id, dados: { pago: !j.pago } })}
          >
            {j.pago ? '✓ Pago' : 'Não pago'}
          </Botao>
        )}
        {j.situacao === 'Marcado' && j.data && j.data >= t && tel && (
          <a className={`inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={linkWhats(tel, msg)} target="_blank" rel="noopener">
            Confirmar
          </a>
        )}
      </div>
    </Card>
  )
}
