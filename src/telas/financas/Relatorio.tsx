import { useParametros } from '../../lib/config'
import { nomeMes } from '../../lib/datas'
import { useFilhos } from '../../lib/filhos'
import { ativoNoMes, indexarMensalidades, reais, resumoMes, useLancamentos, useMensalidades } from '../../lib/financas'
import { avisar } from '../../lib/avisos'
import { Botao, Card, Titulo } from '../../componentes/ui'

/** Prestação de contas do mês: sem nomes de quem pagou ou deixou de pagar. */
export default function Relatorio({ mes }: { mes: string }) {
  const { data: p } = useParametros()
  const { data: ls = [], isLoading } = useLancamentos()
  const { data: ms = [] } = useMensalidades()
  const { data: filhos = [] } = useFilhos()

  if (!p || isLoading) return <Card className="text-suave">Carregando…</Card>

  const r = resumoMes(ls, Number(p.financas.saldo_inicial) || 0, mes)
  const achar = indexarMensalidades(ms)
  const devidos = filhos.filter((f) => ativoNoMes(f, mes) && achar(f.id, mes)?.situacao !== 'nao_devido')
  const pagos = devidos.filter((f) => achar(f.id, mes)?.situacao === 'pago').length

  const texto = [
    `*${p.casa.razao_social || 'Ilé Odò Àlasán Àse Ògòdó'}*`,
    `Prestação de contas — ${nomeMes(mes)}`,
    '',
    `Saldo no início do mês: ${reais(r.inicio)}`,
    '',
    '*Entradas*',
    ...(r.entradas.length ? r.entradas.map(([c, v]) => `• ${c}: ${reais(v)}`) : ['• Nenhuma']),
    `Total: ${reais(r.te)}`,
    '',
    '*Saídas*',
    ...(r.saidas.length ? r.saidas.map(([c, v]) => `• ${c}: ${reais(v)}`) : ['• Nenhuma']),
    `Total: ${reais(r.ts)}`,
    '',
    `*Saldo no fim do mês: ${reais(r.fim)}*`,
    `Mensalidades pagas: ${pagos} de ${devidos.length}`,
    '',
    'Axé!',
  ].join('\n')

  const linhas = (lista: [string, number][], cor: string) =>
    lista.length ? (
      lista.map(([c, v]) => (
        <div key={c} className="flex justify-between border-b border-borda py-1">
          <span>{c}</span>
          <b className={cor}>{reais(v)}</b>
        </div>
      ))
    ) : (
      <div className="text-suave">Nenhuma.</div>
    )

  return (
    <>
      <Card>
        <p className="mt-0 text-sm text-suave">Relatório para mostrar aos filhos, sem nomes de quem pagou ou deixou de pagar.</p>
        <div className="flex justify-between">
          <span>Saldo no início do mês</span>
          <b>{reais(r.inicio)}</b>
        </div>
      </Card>

      <Titulo>Entradas</Titulo>
      <Card>
        {linhas(r.entradas, 'text-ok')}
        <div className="flex justify-between pt-1.5"><b>Total</b><b className="text-ok">{reais(r.te)}</b></div>
      </Card>

      <Titulo>Saídas</Titulo>
      <Card>
        {linhas(r.saidas, 'text-erro')}
        <div className="flex justify-between pt-1.5"><b>Total</b><b className="text-erro">{reais(r.ts)}</b></div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <span className="font-bold">Saldo no fim do mês</span>
          <span className={`font-titulo text-2xl font-bold ${r.fim < 0 ? 'text-erro' : ''}`}>{reais(r.fim)}</span>
        </div>
        <div className="text-sm text-suave">Mensalidades pagas: {pagos} de {devidos.length}</div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <a
            className="inline-flex min-h-9 items-center rounded-[10px] bg-[#25d366] px-3 text-sm font-bold text-[#0b2914]"
            href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
            target="_blank"
            rel="noopener"
          >
            Enviar no WhatsApp
          </a>
          <Botao variante="leve" className="min-h-9 py-1.5 text-sm" onClick={() => navigator.clipboard.writeText(texto).then(() => avisar('Texto copiado'))}>
            Copiar texto
          </Botao>
        </div>
      </Card>
    </>
  )
}
