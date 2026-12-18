import { useEffect, useState, type FormEvent } from 'react'
import { useParametros, useSalvarParametros } from '../lib/config'
import { Botao, Campo, Card, Titulo } from '../componentes/ui'

// Fase 0: só os dois valores principais, para provar leitura e escrita com RLS.
// Fase 1: editor de listas e os demais grupos do painel.
export default function Configuracoes() {
  const { data: p } = useParametros()
  const salvar = useSalvarParametros()
  const [mensal, setMensal] = useState('')
  const [consulta, setConsulta] = useState('')

  useEffect(() => {
    if (!p) return
    setMensal(String(p.financas.mensalidade_minima))
    setConsulta(String(p.buzios.valor_consulta))
  }, [p])

  const num = (v: string) => Number(v.replace(/\./g, '').replace(',', '.')) || 0

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!p) return
    salvar.mutate({
      ...p,
      financas: { ...p.financas, mensalidade_minima: num(mensal) },
      buzios: { ...p.buzios, valor_consulta: num(consulta) },
    })
  }

  return (
    <>
      <Titulo>Configurações</Titulo>
      <Card>
        <form onSubmit={enviar}>
          <Campo rotulo="Mensalidade mínima (R$)" inputMode="decimal" value={mensal} onChange={(e) => setMensal(e.target.value)} />
          <Campo rotulo="Valor da consulta de búzios (R$)" inputMode="decimal" value={consulta} onChange={(e) => setConsulta(e.target.value)} />
          <Botao type="submit" disabled={salvar.isPending}>
            {salvar.isPending ? 'Salvando…' : 'Salvar'}
          </Botao>
          {salvar.isSuccess && <span className="ml-3 text-sm text-ok">Salvo</span>}
          {salvar.isError && <span className="ml-3 text-sm text-erro">Só a Iyá pode alterar.</span>}
        </form>
      </Card>
      <p className="text-sm text-suave">Os outros parâmetros do painel chegam na fase 1.</p>
    </>
  )
}
