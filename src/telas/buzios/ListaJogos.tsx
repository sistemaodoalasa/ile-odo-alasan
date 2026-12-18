import { useState } from 'react'
import { useFilhos } from '../../lib/filhos'
import { pessoaDoJogo, useClientes, useExcluirJogo, type Jogo } from '../../lib/buzios'
import { Tabela } from '../../componentes/ui'
import CartaoJogo, { COLS_JOGO, COLS_JOGO_SEM_NOME } from './CartaoJogo'
import FichaJogo from './FichaJogo'
import FormJogo from './FormJogo'

/** Lista de cartões de jogo, com edição e ficha. Usada em Jogos, na ficha do cliente e no arquivo. */
export default function ListaJogos({ jogos, mostrarNome = true }: { jogos: Jogo[]; mostrarNome?: boolean }) {
  const { data: clientes = [] } = useClientes()
  const { data: filhos = [] } = useFilhos()
  const excluir = useExcluirJogo()
  const [editando, setEditando] = useState<Jogo | null>(null)
  const [ficha, setFicha] = useState<Jogo | null>(null)

  return (
    <>
      {jogos.length > 0 && (
      <Tabela
        cols={mostrarNome ? COLS_JOGO : COLS_JOGO_SEM_NOME}
        cab={mostrarNome ? ['Data', 'Pessoa', 'O que o jogo disse', 'Valor', 'Situação', ''] : ['Data', 'O que o jogo disse', 'Valor', 'Situação', '']}
      >
      {jogos.map((j) => {
        const p = pessoaDoJogo(j, clientes, filhos)
        return (
          <CartaoJogo
            key={j.id}
            j={j}
            nome={p.nome}
            tel={p.tel}
            ehFilho={p.ehFilho}
            mostrarNome={mostrarNome}
            onEditar={() => setEditando(j)}
            onFicha={() => setFicha({ ...j, nasc: j.nasc ?? p.nasc })}
          />
        )
      })}
      </Tabela>
      )}

      {editando && (
        <FormJogo
          jogo={editando}
          onExcluir={async () => {
            await excluir.mutateAsync(editando.id)
          }}
          onFechar={() => setEditando(null)}
        />
      )}
      {ficha && <FichaJogo jogo={ficha} nome={pessoaDoJogo(ficha, clientes, filhos).nome} onFechar={() => setFicha(null)} />}
    </>
  )
}
