import { useState } from 'react'
import type { Campo } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { br, fimDoMes, hoje, mesAtual, mesCurto, nomeMes } from '../../lib/datas'
import {
  contaPaga, contaValeNoMes, reais, useContasFixas, useDesfazerContaFixa, useExcluirContaFixa,
  useLancamentos, usePagarContaFixa, useSalvarContaFixa, type ContaFixa,
} from '../../lib/financas'
import { confirmar } from '../../lib/avisos'
import Formulario from '../../componentes/Formulario'
import { Botao, Card, Grade, Pill, Titulo } from '../../componentes/ui'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'

export default function ContasFixas({ mes }: { mes: string }) {
  const { data: p } = useParametros()
  const { data: contas = [], isLoading } = useContasFixas()
  const { data: ls = [] } = useLancamentos()
  const salvar = useSalvarContaFixa()
  const excluir = useExcluirContaFixa()
  const pagar = usePagarContaFixa()
  const desfazer = useDesfazerContaFixa()

  const [editando, setEditando] = useState<ContaFixa | 'nova' | null>(null)
  const [pagando, setPagando] = useState<ContaFixa | null>(null)

  if (!p || isLoading) return <Card className="text-suave">Carregando…</Card>

  const doMes = contas.filter((c) => contaValeNoMes(c, mes)).sort((a, b) => a.dia - b.dia)
  const total = doMes.reduce((s, c) => s + Number(c.valor), 0)
  const pago = doMes.reduce((s, c) => s + Number(contaPaga(ls, c.id, mes)?.valor ?? 0), 0)

  const campos: Campo[] = [
    { k: 'descricao', rotulo: 'Conta', obrigatorio: true, dica: 'Ex.: Aluguel, Luz, Água, Gás, Internet' },
    { k: 'categoria', rotulo: 'Categoria', tipo: 'escolha', opcoes: p.financas.categorias_gasto, obrigatorio: true },
    { k: 'valor', rotulo: 'Valor por mês (R$)', tipo: 'numero', obrigatorio: true, dica: 'Para contas que variam, use a média. Na hora de pagar dá para ajustar.' },
    { k: 'dia', rotulo: 'Dia do vencimento', tipo: 'numero', obrigatorio: true },
    { k: 'inicio', rotulo: 'Começa em', tipo: 'mes', obrigatorio: true },
    { k: 'fim', rotulo: 'Termina em (opcional)', tipo: 'mes', dica: 'Deixe em branco se não tem data para acabar.' },
  ]
  const camposPagar: Campo[] = [
    { k: 'valor', rotulo: 'Valor pago (R$)', tipo: 'numero', obrigatorio: true },
    { k: 'data', rotulo: 'Data do pagamento', tipo: 'data', obrigatorio: true },
  ]

  return (
    <>
      <Card>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-sm text-suave">Contas do mês</div>
            <div className="font-titulo text-2xl font-bold">{reais(total)}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-suave">Já pago</div>
            <div className="font-titulo text-2xl font-bold text-ok">{reais(pago)}</div>
          </div>
        </div>
        <Botao edita className={`mt-2 ${pequeno}`} onClick={() => setEditando('nova')}>+ Conta fixa</Botao>
      </Card>

      {!doMes.length && <Card className="text-center text-suave">Nenhuma conta fixa em {nomeMes(mes)}.</Card>}
      <Grade>
      {doMes.map((c) => {
        const l = contaPaga(ls, c.id, mes)
        const atrasada = !l && `${mes}-${String(c.dia).padStart(2, '0')}` < hoje()
        return (
          <Card key={c.id}>
            <div className="flex items-start justify-between gap-2">
              <button className="text-left" onClick={() => setEditando(c)}>
                <div className="font-bold">{c.descricao}</div>
                <div className="text-sm text-suave">{c.categoria} · vence dia {c.dia} · {reais(c.valor)}</div>
                {l && <div className="text-sm text-suave">Pago {reais(l.valor)} em {br(l.data)}</div>}
              </button>
              <Pill tom={l ? 'ok' : atrasada ? 'erro' : undefined}>{l ? '✓ Paga' : atrasada ? 'Atrasada' : 'A pagar'}</Pill>
            </div>
            <div className="mt-2">
              {l ? (
                <Botao edita variante="leve" className={pequeno} onClick={async () => (await confirmar({ titulo: 'Desfazer o pagamento?', texto: `${c.descricao}, ${nomeMes(mes)}.`, botao: 'Desfazer', perigo: true })) && desfazer.mutate({ conta_id: c.id, mes })}>
                  Desfazer
                </Botao>
              ) : (
                <Botao edita className={pequeno} onClick={() => setPagando(c)}>Marcar como paga</Botao>
              )}
            </div>
          </Card>
        )
      })}
      </Grade>

      {contas.length > doMes.length && (
        <>
          <Titulo>Outras contas</Titulo>
          <Card>
            {contas.filter((c) => !contaValeNoMes(c, mes)).map((c) => (
              <button key={c.id} onClick={() => setEditando(c)} className="flex w-full justify-between border-b border-borda py-1.5 text-left last:border-0">
                <span>{c.descricao}</span>
                <span className="text-sm text-suave">{mesCurto(c.inicio)}{c.fim ? ` a ${mesCurto(c.fim)}` : ' em diante'}</span>
              </button>
            ))}
          </Card>
        </>
      )}

      {editando && (
        <Formulario
          titulo={editando === 'nova' ? 'Nova conta fixa' : editando.descricao}
          campos={campos}
          inicial={editando === 'nova' ? { inicio: mesAtual(), dia: '10' } : { ...editando, valor: String(editando.valor).replace('.', ','), dia: String(editando.dia) }}
          onSalvar={(v) => salvar.mutateAsync({ id: editando === 'nova' ? undefined : editando.id, dados: { ...v, dia: Math.min(31, Math.max(1, Math.round(Number(v.dia) || 10))) } })}
          onExcluir={editando === 'nova' ? undefined : () => excluir.mutateAsync(editando.id)}
          onFechar={() => setEditando(null)}
        />
      )}

      {pagando && (
        <Formulario
          titulo={`${pagando.descricao} — ${nomeMes(mes)}`}
          campos={camposPagar}
          inicial={{
            valor: String(pagando.valor).replace('.', ','),
            data: `${mes}-${String(Math.min(pagando.dia, +fimDoMes(mes).slice(8))).padStart(2, '0')}`,
          }}
          onSalvar={(v) => pagar.mutateAsync({ conta: pagando, mes, valor: Number(v.valor), data: String(v.data) })}
          onFechar={() => setPagando(null)}
        />
      )}
    </>
  )
}
