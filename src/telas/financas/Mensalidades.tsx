import { useState } from 'react'
import type { Campo } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { br, hoje, mesCurto, nomeMes } from '../../lib/datas'
import { linkWhats, useFilhos, type Filho } from '../../lib/filhos'
import {
  ativoNoMes, inadimplentes, indexarMensalidades, reais, textoCobranca, textoRecibo,
  useDesfazerMensalidade, useMensalidades, useNaoDevido, usePagarMensalidade,
} from '../../lib/financas'
import { confirmar } from '../../lib/avisos'
import Formulario from '../../componentes/Formulario'
import { Botao, Card, Linha, Pill, Tabela, Titulo } from '../../componentes/ui'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'
const COLS_MENS = 'lg:grid-cols-[minmax(0,2fr)_8rem_minmax(0,1.5fr)_minmax(0,2.2fr)]'

export default function Mensalidades({ mes }: { mes: string }) {
  const { data: filhos = [] } = useFilhos()
  const { data: ms = [], isLoading } = useMensalidades()
  const { data: p } = useParametros()
  const pagar = usePagarMensalidade()
  const naoDevido = useNaoDevido()
  const desfazer = useDesfazerMensalidade()

  const [acao, setAcao] = useState<{ tipo: 'pagar' | 'nao'; filho: Filho } | null>(null)
  const [verInad, setVerInad] = useState(false)

  if (!p || isLoading) return <Card className="text-suave">Carregando…</Card>

  const minimo = Number(p.financas.mensalidade_minima)
  const achar = indexarMensalidades(ms)
  const lista = filhos.filter((f) => ativoNoMes(f, mes))
  const pagos = lista.filter((f) => achar(f.id, mes)?.situacao === 'pago')
  const devidos = lista.filter((f) => achar(f.id, mes)?.situacao !== 'nao_devido')
  const recebido = pagos.reduce((s, f) => s + Number(achar(f.id, mes)?.valor ?? 0), 0)
  const inad = inadimplentes(filhos, ms, p.financas.inicio_mensalidades)
  const antesDoInicio = mes < p.financas.inicio_mensalidades

  const camposPagar: Campo[] = [
    { k: 'valor', rotulo: `Valor pago (mínimo ${reais(minimo)})`, tipo: 'numero', obrigatorio: true, dica: p.financas.excedente_vira_doacao ? 'O que passar do mínimo entra como doação.' : undefined },
    { k: 'data', rotulo: 'Data do pagamento', tipo: 'data', obrigatorio: true },
  ]
  const camposNao: Campo[] = [{ k: 'motivo', rotulo: 'Motivo', dica: 'Ex.: afastado por saúde, isento pela Iyá' }]

  return (
    <>
      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Recebido</div>
            <div className="font-titulo text-2xl font-bold text-ok">{reais(recebido)}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-suave">Pagaram</div>
            <div className="font-titulo text-2xl font-bold">
              {pagos.length}<span className="text-base text-suave"> de {devidos.length}</span>
            </div>
          </div>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-md bg-borda">
          <i className="block h-full bg-cobre" style={{ width: `${devidos.length ? Math.round((pagos.length / devidos.length) * 100) : 0}%` }} />
        </div>
        {antesDoInicio && <p className="mb-0 text-sm text-suave">Mês anterior ao início da cobrança pelo sistema ({nomeMes(p.financas.inicio_mensalidades)}).</p>}
      </Card>

      {inad.length > 0 && (
        <Card>
          <button className="flex w-full items-center justify-between text-left" onClick={() => setVerInad(!verInad)}>
            <span className="font-bold text-erro">{inad.length} {inad.length > 1 ? 'filhos com meses em aberto' : 'filho com meses em aberto'}</span>
            <Pill tom="erro">{verInad ? 'Fechar' : 'Ver'}</Pill>
          </button>
          {verInad &&
            inad.map(({ filho, meses }) => (
              <div key={filho.id} className="flex items-center justify-between gap-2 border-t border-borda py-1.5">
                <div>
                  <div className="font-semibold">{filho.nome}</div>
                  <div className="text-sm text-suave">{meses.map(mesCurto).join(', ')}</div>
                </div>
                <b className="shrink-0 text-erro">{reais(meses.length * minimo)}</b>
              </div>
            ))}
        </Card>
      )}

      <Titulo>Filhos <span className="text-suave">({lista.length})</span></Titulo>
      {!lista.length && <Card className="text-center text-suave">Nenhum filho ativo neste mês.</Card>}
      {lista.length > 0 && (
      <Tabela cols={COLS_MENS} cab={['Filho', 'Situação', 'Pagamento', '']}>
      {lista.map((f) => {
        const m = achar(f.id, mes)
        return (
          <Linha key={f.id} cols={COLS_MENS}>
            <div className="min-w-0 flex-1 font-bold">{f.nome}</div>
            <div className="shrink-0">
              <Pill tom={m?.situacao === 'pago' ? 'ok' : m ? undefined : 'erro'}>
                {m?.situacao === 'pago' ? '✓ Pago' : m ? 'Não devido' : 'Pendente'}
              </Pill>
            </div>
            {(m?.situacao === 'pago' || m?.situacao === 'nao_devido') ? (
              <div className="basis-full text-sm text-suave lg:basis-auto">
                {m.situacao === 'pago' ? `${reais(m.valor)} em ${br(m.data)}` : `Não devido${m.motivo ? `: ${m.motivo}` : ''}`}
              </div>
            ) : (
              <div className="hidden lg:block" />
            )}
            <div className="flex basis-full flex-wrap gap-1.5 lg:basis-auto lg:justify-end">
              {!m && (
                <>
                  <Botao edita className={pequeno} onClick={() => setAcao({ tipo: 'pagar', filho: f })}>Pagar</Botao>
                  <Botao edita variante="leve" className={pequeno} onClick={() => setAcao({ tipo: 'nao', filho: f })}>Não devido</Botao>
                  {f.tel && (
                    <a className={`inline-flex items-center rounded-[10px] bg-[#25d366] font-bold text-[#0b2914] ${pequeno}`} href={linkWhats(f.tel, textoCobranca(f.nome, mes, minimo))} target="_blank" rel="noopener">
                      Cobrar
                    </a>
                  )}
                </>
              )}
              {m?.situacao === 'pago' && f.tel && (
                <a
                  className={`inline-flex items-center rounded-[10px] border border-borda font-semibold text-marrom ${pequeno}`}
                  href={linkWhats(f.tel, textoRecibo(p, f.nome, `mensalidade de ${nomeMes(mes)}`, Number(m.valor), m.data ?? hoje(), m.id))}
                  target="_blank"
                  rel="noopener"
                >
                  Recibo
                </a>
              )}
              {m && (
                <Botao
                  edita
                  variante="leve"
                  className={pequeno}
                  disabled={desfazer.isPending}
                  onClick={async () => (await confirmar({ titulo: 'Desfazer esta mensalidade?', texto: `${f.nome}, ${nomeMes(mes)}. O lançamento sai do caixa.`, botao: 'Desfazer', perigo: true })) && desfazer.mutate(m.id)}
                >
                  Desfazer
                </Botao>
              )}
            </div>
          </Linha>
        )
      })}
      </Tabela>
      )}

      {acao?.tipo === 'pagar' && (
        <Formulario
          titulo={`Mensalidade de ${acao.filho.nome} — ${nomeMes(mes)}`}
          campos={camposPagar}
          inicial={{ valor: String(minimo).replace('.', ','), data: hoje() }}
          onSalvar={(v) => pagar.mutateAsync({ filho_id: acao.filho.id, mes, valor: Number(v.valor), data: String(v.data) })}
          onFechar={() => setAcao(null)}
        />
      )}
      {acao?.tipo === 'nao' && (
        <Formulario
          titulo={`${acao.filho.nome} não deve ${nomeMes(mes)}`}
          campos={camposNao}
          onSalvar={(v) => naoDevido.mutateAsync({ filho_id: acao.filho.id, mes, motivo: (v.motivo as string) ?? null })}
          onFechar={() => setAcao(null)}
        />
      )}
    </>
  )
}
