import { useEffect, useState, type FormEvent } from 'react'
import { numero } from '../lib/campos'
import { useParametros, useSalvarParametros } from '../lib/config'
import { Botao, Campo, Card, Titulo } from '../componentes/ui'
import Usuarios from './Usuarios'

// Valores principais. O editor das listas (categorias, cargos, almoxarifados…) vem num lote próximo.
export default function Configuracoes() {
  const { data: p } = useParametros()
  const salvar = useSalvarParametros()
  const [v, setV] = useState({ mensal: '', consulta: '', saldo: '', inicio: '', projecao: '', excedente: true, buzCaixa: true })

  useEffect(() => {
    if (!p) return
    const br = (n: number) => String(n ?? 0).replace('.', ',')
    setV({
      mensal: br(p.financas.mensalidade_minima),
      consulta: br(p.buzios.valor_consulta),
      saldo: br(p.financas.saldo_inicial),
      inicio: p.financas.inicio_mensalidades ?? '',
      projecao: String(p.financas.meses_projecao ?? 12),
      excedente: p.financas.excedente_vira_doacao !== false,
      buzCaixa: p.buzios.entra_no_caixa !== false,
    })
  }, [p])

  const muda = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value })

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!p) return
    salvar.mutate({
      ...p,
      financas: {
        ...p.financas,
        mensalidade_minima: numero(v.mensal) ?? 0,
        saldo_inicial: numero(v.saldo) ?? 0,
        inicio_mensalidades: v.inicio || p.financas.inicio_mensalidades,
        meses_projecao: Math.max(1, Math.round(numero(v.projecao) ?? 12)),
        excedente_vira_doacao: v.excedente,
      },
      buzios: { ...p.buzios, valor_consulta: numero(v.consulta) ?? 0, entra_no_caixa: v.buzCaixa },
    })
  }

  return (
    <>
      <Titulo>Configurações</Titulo>
      <Usuarios />
      <form onSubmit={enviar}>
        <Card>
          <div className="mb-2 font-titulo text-[15px] font-bold text-marrom">Finanças</div>
          <Campo rotulo="Mensalidade mínima (R$)" inputMode="decimal" value={v.mensal} onChange={muda('mensal')} />
          <label className="my-2 flex items-center gap-2.5 text-base">
            <input type="checkbox" className="h-[22px] w-[22px] accent-[var(--br)]" checked={v.excedente} onChange={(e) => setV({ ...v, excedente: e.target.checked })} />
            O que passar do mínimo entra como doação
          </label>
          <Campo rotulo="Cobrar mensalidades pelo sistema a partir de" type="month" value={v.inicio} onChange={muda('inicio')} />
          <p className="-mt-1 mb-2 text-xs text-suave">Meses antes disso não aparecem como atraso.</p>
          <Campo rotulo="Saldo do caixa antes de começar a usar o sistema (R$)" inputMode="decimal" value={v.saldo} onChange={muda('saldo')} />
          <Campo rotulo="Meses do saldo projetado" inputMode="numeric" value={v.projecao} onChange={muda('projecao')} />
        </Card>
        <Card>
          <div className="mb-2 font-titulo text-[15px] font-bold text-marrom">Búzios</div>
          <Campo rotulo="Valor da consulta (R$)" inputMode="decimal" value={v.consulta} onChange={muda('consulta')} />
          <label className="my-2 flex items-center gap-2.5 text-base">
            <input type="checkbox" className="h-[22px] w-[22px] accent-[var(--br)]" checked={v.buzCaixa} onChange={(e) => setV({ ...v, buzCaixa: e.target.checked })} />
            Jogos pagos entram no caixa da casa
          </label>
        </Card>
        <Botao type="submit" disabled={salvar.isPending}>{salvar.isPending ? 'Salvando…' : 'Salvar'}</Botao>
        {salvar.isSuccess && <span className="ml-3 text-sm text-ok">Salvo</span>}
        {salvar.isError && <span className="ml-3 text-sm text-erro">Sem permissão para alterar.</span>}
      </form>
    </>
  )
}
