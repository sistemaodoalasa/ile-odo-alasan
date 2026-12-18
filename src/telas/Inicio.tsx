import { pode, resumoPermissoes } from '../lib/permissoes'
import { useState } from 'react'
import { itensDoDia, useEventos } from '../lib/agenda'
import { itensBuzios, useClientes, useJogos } from '../lib/buzios'
import { useAuth } from '../lib/auth'
import { avisar } from '../lib/avisos'
import { supabase } from '../lib/supabase'
import Formulario from '../componentes/Formulario'
import { useParametros } from '../lib/config'
import { ddmm, hoje, mesAtual, MESES } from '../lib/datas'
import { ativo, obrigacoesDe, useFilhos, useObrigacoesPagas } from '../lib/filhos'
import { ativoNoMes, indexarMensalidades, reais, resumoMes, saldoAte, useContasFixas, useLancamentos, useMensalidades } from '../lib/financas'
import { Botao, Card, Titulo } from '../componentes/ui'
import type { Aba } from '../componentes/NavInferior'
import { tarefasAtrasadas, useFestas } from '../lib/festas'
import { baixo, fq, useItens } from '../lib/estoque'

const NOME_PAPEL = { iya: 'Iyá (dona da casa)', admin: 'Equipe da casa', membro: 'Membro' }

export default function Inicio({ irPara }: { irPara: (aba: Aba) => void }) {
  const { perfil, sair } = useAuth()
  const { data: p } = useParametros()
  const { data: filhos = [] } = useFilhos()
  const { data: pagas } = useObrigacoesPagas()
  const { data: ls = [] } = useLancamentos()
  const { data: ms = [] } = useMensalidades()
  const { data: eventos = [] } = useEventos()
  const { data: contas = [] } = useContasFixas()
  const { data: jogos = [] } = useJogos()
  const { data: clientes = [] } = useClientes()
  const { data: festas = [] } = useFestas()
  const { data: itens = [] } = useItens()

  const [trocarSenha, setTrocarSenha] = useState(false)

  const mes = mesAtual()
  const inicial = Number(p?.financas.saldo_inicial) || 0
  const saldo = saldoAte(ls, inicial, hoje())
  const r = resumoMes(ls, inicial, mes)
  const achar = indexarMensalidades(ms)
  const devidos = filhos.filter((f) => ativoNoMes(f, mes) && achar(f.id, mes)?.situacao !== 'nao_devido')
  const pagos = devidos.filter((f) => achar(f.id, mes)?.situacao === 'pago').length
  const dia = (k: number) => {
    const d = new Date()
    d.setDate(d.getDate() + k)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  const fontes = { eventos, filhos, contas, lancamentos: ls, festas, buzios: itensBuzios(jogos, clientes, filhos) }
  const avisos = [...itensDoDia(dia(0), fontes).map((x) => ['Hoje', x] as const), ...itensDoDia(dia(1), fontes).map((x) => ['Amanhã', x] as const)]
  const proximos = Array.from({ length: 29 }, (_, i) => dia(i + 2)).flatMap((d) => itensDoDia(d, fontes).map((x) => [d, x] as const))
  const atrasadas = pode(perfil, 'filhos') ? filhos.filter((f) => ativo(f) && obrigacoesDe(f, pagas?.get(f.id)).some((o) => o.atrasada)) : []
  const tarefas = tarefasAtrasadas(festas)
  const acabando = itens.filter(baixo)

  return (
    <>
      <Titulo>Axé{perfil?.nome ? `, ${perfil.nome.split(' ')[0]}` : ''}!</Titulo>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
      <div>
      {!avisos.length && !atrasadas.length && !tarefas.length && !acabando.length && (
        <Card className="text-suave">Nada pendente para hoje e amanhã. Axé!</Card>
      )}

      {avisos.map(([quando, x], i) => (
        <div key={i} className="my-2 rounded-[14px] bg-marrom px-3.5 py-3 text-[#fff3ea]">
          <b className="text-pessego">{quando}:</b> {x.texto}
        </div>
      ))}

      {atrasadas.length > 0 && (
        <button className="block w-full text-left" onClick={() => irPara('filhos')}>
          <Card>
            <div className="font-bold text-erro">
              {atrasadas.length} {atrasadas.length > 1 ? 'filhos com obrigação atrasada' : 'filho com obrigação atrasada'}
            </div>
            <div className="text-sm text-suave">{atrasadas.slice(0, 4).map((f) => f.nome.split(' ')[0]).join(', ')}{atrasadas.length > 4 ? '…' : ''}</div>
          </Card>
        </button>
      )}

      {tarefas.length > 0 && (
        <button className="block w-full text-left" onClick={() => irPara('festas')}>
          <Card>
            <div className="font-bold text-erro">
              {tarefas.length} {tarefas.length > 1 ? 'tarefas de festa atrasadas' : 'tarefa de festa atrasada'}
            </div>
            {tarefas.slice(0, 4).map(({ festa, tarefa }) => (
              <div key={tarefa.id} className="text-sm text-suave">• {tarefa.t} — {festa.nome}{tarefa.resp ? ` (${tarefa.resp})` : ''}</div>
            ))}
          </Card>
        </button>
      )}

      {acabando.length > 0 && (
        <button className="block w-full text-left" onClick={() => irPara('estoque')}>
          <Card>
            <div className="font-bold text-erro">
              {acabando.length} {acabando.length > 1 ? 'itens acabando no estoque' : 'item acabando no estoque'}
            </div>
            <div className="text-sm text-suave">
              {acabando.slice(0, 5).map((i) => `${i.nome} (${fq(i.qtd)})`).join(', ')}{acabando.length > 5 ? '…' : ''}
            </div>
          </Card>
        </button>
      )}
      </div>

      <div>
      {pode(perfil, 'financas') && <>
      <Titulo>{MESES[+mes.slice(5) - 1]}</Titulo>
      <button className="block w-full text-left" onClick={() => irPara('financas')}>
        <Card>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-sm text-suave">Em caixa agora</div>
              <div className={`font-titulo text-2xl font-bold ${saldo < 0 ? 'text-erro' : ''}`}>{reais(saldo)}</div>
            </div>
            <div>
              <div className="text-sm text-suave">Mensalidades</div>
              <div className="font-titulo text-2xl font-bold">
                {pagos}<span className="text-base text-suave"> de {devidos.length}</span>
              </div>
            </div>
            <div>
              <div className="text-sm text-suave">Entrou no mês</div>
              <div className="font-bold text-ok">{reais(r.te)}</div>
            </div>
            <div>
              <div className="text-sm text-suave">Saiu no mês</div>
              <div className="font-bold text-erro">{reais(r.ts)}</div>
            </div>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-md bg-borda">
            <i className="block h-full bg-cobre" style={{ width: `${devidos.length ? Math.round((pagos / devidos.length) * 100) : 0}%` }} />
          </div>
        </Card>
      </button>
      </>}

      <Titulo>Próximos 30 dias</Titulo>
      <button className="block w-full text-left" onClick={() => pode(perfil, 'agenda') && irPara('agenda')}>
        <Card>
          {proximos.length ? (
            proximos.slice(0, 12).map(([d, x], i) => (
              <div key={i} className="flex items-center justify-between gap-2 py-1">
                <span>
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: x.cor }} />
                  {x.texto}
                </span>
                <span className="shrink-0 text-sm text-suave">{ddmm(d)}</span>
              </div>
            ))
          ) : (
            <span className="text-suave">Nada marcado nos próximos dias.</span>
          )}
          {proximos.length > 12 && <div className="pt-1 text-sm text-suave">… e mais {proximos.length - 12} na Agenda.</div>}
        </Card>
      </button>

      <Card>
        <div className="text-sm text-suave">Você entrou como</div>
        <div className="font-bold">{perfil && NOME_PAPEL[perfil.papel]}</div>
        {perfil && perfil.papel !== 'iya' && <div className="text-sm">{resumoPermissoes(perfil)}</div>}
        <div className="text-sm text-suave">{perfil?.email}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Botao variante="leve" className="min-h-9 py-1.5 text-sm" onClick={() => setTrocarSenha(true)}>Trocar minha senha</Botao>
          <Botao variante="leve" className="min-h-9 py-1.5 text-sm" onClick={sair}>Sair</Botao>
        </div>
      </Card>
      </div>
      </div>

      {trocarSenha && (
        <Formulario
          titulo="Trocar minha senha"
          campos={[
            { k: 'senha', rotulo: 'Nova senha', tipo: 'senha', obrigatorio: true, dica: 'Pelo menos 8 caracteres' },
            { k: 'repete', rotulo: 'Repita a nova senha', tipo: 'senha', obrigatorio: true },
          ]}
          onSalvar={async (v) => {
            const senha = String(v.senha ?? '')
            if (senha.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.')
            if (senha !== v.repete) throw new Error('As duas senhas não são iguais.')
            const { error } = await supabase.auth.updateUser({ password: senha })
            if (error) throw error
            avisar('Senha trocada')
          }}
          onFechar={() => setTrocarSenha(false)}
        />
      )}
    </>
  )
}
