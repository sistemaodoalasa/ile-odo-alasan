import { useMemo } from 'react'
import { normalizar, type Campo, type Valores } from '../../lib/campos'
import { useParametros } from '../../lib/config'
import { hoje } from '../../lib/datas'
import { useFilhos, ativo } from '../../lib/filhos'
import { FORMAS, SITUACOES, pessoaDoJogo, useClientes, useSalvarJogo, type Jogo } from '../../lib/buzios'
import Formulario from '../../componentes/Formulario'

type Props = {
  jogo?: Jogo
  inicial?: { pasta?: 'Cliente' | 'Filho de santo'; nome?: string; situacao?: Jogo['situacao'] }
  aposSalvar?: (id: string) => void
  onExcluir?: () => Promise<void>
  onFechar: () => void
}

/** Marcar, registrar ou editar um jogo. Cliente novo é cadastrado junto. */
export default function FormJogo({ jogo, inicial, aposSalvar, onExcluir, onFechar }: Props) {
  const { data: clientes = [] } = useClientes()
  const { data: filhos = [] } = useFilhos()
  const { data: p } = useParametros()
  const salvar = useSalvarJogo()

  const ativos = filhos.filter((f) => ativo(f))
  const campos: Campo[] = useMemo(
    () => [
      { k: 'pasta', rotulo: 'Pasta', tipo: 'escolha', opcoes: ['Cliente', 'Filho de santo'], obrigatorio: true },
      { k: 'nome', rotulo: 'Nome', tipo: 'lista', opcoes: [...clientes.map((c) => c.nome), ...ativos.map((f) => f.nome)], obrigatorio: true, dica: 'Cliente novo é cadastrado automaticamente.' },
      { k: 'tel', rotulo: 'WhatsApp (cliente novo)', tipo: 'tel' },
      { k: 'nasc', rotulo: 'Data de nascimento', tipo: 'data', dica: 'Usada na somatória da ficha.' },
      { k: 'indicado', rotulo: 'Indicado por (cliente novo)', tipo: 'lista', opcoes: ativos.map((f) => f.nome) },
      { k: 'data', rotulo: 'Data do jogo', tipo: 'data', secao: 'Jogo', dica: 'Em branco = vai para a fila de espera.' },
      { k: 'hora', rotulo: 'Horário', tipo: 'hora' },
      { k: 'valor', rotulo: 'Valor (R$)', tipo: 'numero', dica: 'Filho de santo costuma ser R$ 0.' },
      { k: 'situacao', rotulo: 'Situação', tipo: 'escolha', opcoes: SITUACOES, obrigatorio: true, dica: 'Não há estorno: para cancelar, remarque a data ou mande para a fila.' },
      { k: 'pago', rotulo: 'Já foi pago', tipo: 'sim' },
      { k: 'forma', rotulo: 'Forma de pagamento', tipo: 'escolha', opcoes: FORMAS },
      { k: 'ebo', rotulo: 'Ebó, banho ou trabalho indicado', tipo: 'area', secao: 'Depois do jogo' },
      { k: 'ebo_valor', rotulo: 'Valor do trabalho indicado (R$)', tipo: 'numero' },
      { k: 'retorno', rotulo: 'Data de retorno', tipo: 'data' },
      { k: 'obs', rotulo: 'Observações', tipo: 'area' },
    ],
    [clientes, ativos],
  )

  const valores: Valores = jogo
    ? {
        ...jogo,
        pasta: jogo.filho_id ? 'Filho de santo' : 'Cliente',
        nome: pessoaDoJogo(jogo, clientes, filhos).nome,
        hora: jogo.hora?.slice(0, 5) ?? '',
        valor: String(jogo.valor ?? 0).replace('.', ','),
        ebo_valor: jogo.ebo_valor == null ? '' : String(jogo.ebo_valor).replace('.', ','),
      }
    : {
        pasta: inicial?.pasta ?? 'Cliente',
        nome: inicial?.nome ?? '',
        data: hoje(),
        situacao: inicial?.situacao ?? 'Marcado',
        valor: inicial?.pasta === 'Filho de santo' ? '0' : String(p?.buzios.valor_consulta ?? 0).replace('.', ','),
      }

  async function onSalvar(v: Valores) {
    const ehFilho = v.pasta === 'Filho de santo'
    const nome = String(v.nome ?? '').trim()
    const igual = (x: { nome: string }) => normalizar(x.nome) === normalizar(nome)
    const dados: Valores = {
      data: v.data ?? null,
      hora: v.hora ?? null,
      valor: v.valor ?? 0,
      situacao: v.data ? v.situacao : 'Na fila',
      pago: v.pago,
      forma: v.forma ?? null,
      ebo: v.ebo ?? null,
      ebo_valor: v.ebo_valor ?? null,
      retorno: v.retorno ?? null,
      obs: v.obs ?? null,
    }
    let clienteNovo: Valores | undefined

    if (ehFilho) {
      const f = filhos.find(igual)
      if (!f) throw new Error('Esse nome não está em Filhos. Escolha da lista ou cadastre o filho primeiro.')
      Object.assign(dados, { filho_id: f.id, cliente_id: null, nasc: v.nasc ?? f.nasc })
    } else {
      const c = clientes.find(igual)
      if (c) Object.assign(dados, { cliente_id: c.id, filho_id: null, nasc: v.nasc ?? c.nasc })
      else {
        const ind = filhos.find((f) => normalizar(f.nome) === normalizar(String(v.indicado ?? '')))
        clienteNovo = {
          nome,
          tel: v.tel ?? null,
          nasc: v.nasc ?? null,
          indicado_por: ind?.id ?? null,
          como_conheceu: v.indicado ? `Indicação de ${v.indicado}` : null,
        }
        dados.nasc = v.nasc ?? null
      }
    }

    const id = await salvar.mutateAsync({ id: jogo?.id, jogo: dados, clienteNovo })
    aposSalvar?.(id)
  }

  return (
    <Formulario
      titulo={jogo ? 'Editar jogo' : inicial?.situacao === 'Realizado' ? 'Ficha de jogo' : 'Marcar jogo de búzios'}
      campos={campos}
      inicial={valores}
      onSalvar={onSalvar}
      onExcluir={onExcluir}
      onFechar={onFechar}
    />
  )
}
