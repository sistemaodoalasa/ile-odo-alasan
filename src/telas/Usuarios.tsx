import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { confirmar } from '../lib/avisos'
import { mensagemErro } from '../lib/campos'
import { MODULOS, NOME_NIVEL, resumoPermissoes, type Nivel, type Permissoes } from '../lib/permissoes'
import type { Perfil } from '../lib/supabase'
import { useCriarUsuario, useDefinirSenha, useExcluirUsuario, useSalvarUsuario, useUsuarios } from '../lib/usuarios'
import Folha from '../componentes/Folha'
import { Botao, Campo, Card } from '../componentes/ui'

const pequeno = 'min-h-9 py-1.5 px-3 text-sm'

/** Usuários e permissões por módulo. Só aparece para quem tem acesso total. */
export default function Usuarios() {
  const { perfil } = useAuth()
  const { data: usuarios = [], isLoading } = useUsuarios()
  const [aberto, setAberto] = useState<Perfil | 'novo' | null>(null)

  return (
    <Card>
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="font-titulo text-[15px] font-bold text-marrom">Usuários e permissões</div>
        <Botao className={pequeno} onClick={() => setAberto('novo')}>+ Usuário</Botao>
      </div>
      <p className="mt-0 text-xs text-suave">Cada pessoa entra com o próprio e-mail e senha. Escolha o que ela vê e o que pode alterar em cada módulo.</p>
      {isLoading && <div className="text-suave">Carregando…</div>}
      {usuarios.map((u) => (
        <button key={u.id} className="flex w-full items-start justify-between gap-2 border-b border-borda py-2 text-left last:border-0" onClick={() => setAberto(u)}>
          <div className="min-w-0">
            <div className="font-semibold">
              {u.nome || u.email}
              {u.id === perfil?.id && <span className="text-sm font-normal text-suave"> (você)</span>}
            </div>
            <div className="truncate text-sm text-suave">{u.email}</div>
            <div className="text-sm">{resumoPermissoes(u)}</div>
          </div>
          <span className="text-suave">›</span>
        </button>
      ))}
      {aberto && <FormUsuario usuario={aberto === 'novo' ? null : aberto} onFechar={() => setAberto(null)} />}
    </Card>
  )
}

function FormUsuario({ usuario, onFechar }: { usuario: Perfil | null; onFechar: () => void }) {
  const { perfil } = useAuth()
  const criar = useCriarUsuario()
  const salvar = useSalvarUsuario()
  const senhaNova = useDefinirSenha()
  const excluir = useExcluirUsuario()

  const ehIyaAlvo = usuario?.papel === 'iya'
  const souIya = perfil?.papel === 'iya'
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [senha, setSenha] = useState('')
  const [total, setTotal] = useState(!!usuario?.permissoes?.total)
  const [niveis, setNiveis] = useState<Record<string, Nivel>>(() =>
    Object.fromEntries(MODULOS.map((m) => [m.id, (usuario?.permissoes?.[m.id] as Nivel) ?? 'nenhum'])),
  )
  const [trocandoSenha, setTrocandoSenha] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const permissoes = (): Permissoes => {
    if (total) return { total: true }
    const p: Permissoes = {}
    for (const m of MODULOS) if (niveis[m.id] !== 'nenhum') p[m.id] = niveis[m.id]
    return p
  }

  async function tentar(fn: () => Promise<void>) {
    setErro('')
    setOcupado(true)
    try {
      await fn()
      onFechar()
    } catch (err) {
      setErro(mensagemErro(err))
    } finally {
      setOcupado(false)
    }
  }

  function enviar() {
    if (!usuario) {
      if (!email.trim()) return setErro('Preencha o e-mail.')
      if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
      return tentar(() => criar.mutateAsync({ email: email.trim(), senha, nome: nome.trim(), permissoes: permissoes() }))
    }
    return tentar(() => salvar.mutateAsync({ id: usuario.id, nome: nome.trim(), permissoes: permissoes() }))
  }

  return (
    <Folha titulo={usuario ? usuario.nome || usuario.email : 'Novo usuário'} onFechar={onFechar}>
      <Campo rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} />
      {!usuario ? (
        <>
          <Campo rotulo="E-mail (é o login) *" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Campo rotulo="Senha inicial * (pelo menos 8 caracteres)" type="text" autoComplete="off" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <p className="-mt-1 mb-2 text-xs text-suave">Passe a senha para a pessoa. Depois ela pode trocar no Início, em "Trocar minha senha".</p>
        </>
      ) : (
        <div className="mb-2 text-sm text-suave">Login: {usuario.email}</div>
      )}

      {ehIyaAlvo ? (
        <div className="my-3 rounded-[10px] bg-borda px-3 py-2 text-sm">A Iyá tem sempre acesso total a todos os módulos.</div>
      ) : (
        <>
          <div className="mt-3 mb-1 border-t border-borda pt-2.5 font-titulo text-[15px] font-bold text-marrom">O que pode fazer</div>
          {souIya && (
            <label className="my-2 flex items-center gap-2.5 text-base">
              <input type="checkbox" className="h-[22px] w-[22px] accent-[var(--br)]" checked={total} onChange={(e) => setTotal(e.target.checked)} />
              <span>
                Acesso total
                <span className="block text-xs text-suave">Vê e altera tudo, cria usuários e muda as configurações.</span>
              </span>
            </label>
          )}
          {!total && (
            <div className="rounded-[10px] border border-borda">
              {MODULOS.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-borda px-3 py-2 last:border-0">
                  <span className="font-semibold">{m.rotulo}</span>
                  <div className="flex overflow-hidden rounded-[10px] border border-borda">
                    {(['nenhum', 'ver', 'editar'] as Nivel[]).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setNiveis({ ...niveis, [m.id]: n })}
                        className={`px-2.5 py-1.5 text-sm ${niveis[m.id] === n ? 'bg-marrom font-bold text-[#fff3ea]' : 'text-suave'}`}
                      >
                        {NOME_NIVEL[n]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!total && <p className="mb-0 text-xs text-suave">Configurações e usuários ficam só para quem tem acesso total.</p>}
        </>
      )}

      {trocandoSenha && (
        <div className="mt-3 rounded-[10px] border border-borda px-3 py-2">
          <Campo rotulo="Nova senha (pelo menos 8 caracteres)" type="text" autoComplete="off" value={senha} onChange={(e) => setSenha(e.target.value)} />
          <Botao
            className={pequeno}
            disabled={ocupado}
            onClick={() => {
              if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
              tentar(() => senhaNova.mutateAsync({ id: usuario!.id, senha }))
            }}
          >
            Gravar nova senha
          </Botao>
        </div>
      )}

      {erro && <p className="text-sm text-erro">{erro}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Botao disabled={ocupado} onClick={enviar}>{ocupado ? 'Salvando…' : usuario ? 'Salvar' : 'Criar usuário'}</Botao>
        <Botao variante="leve" onClick={onFechar}>Cancelar</Botao>
        {usuario && !trocandoSenha && (!ehIyaAlvo || souIya) && (
          <Botao variante="leve" onClick={() => { setSenha(''); setTrocandoSenha(true) }}>Trocar senha</Botao>
        )}
        {usuario && !ehIyaAlvo && usuario.id !== perfil?.id && (
          <Botao
            className="ml-auto bg-erro"
            disabled={ocupado}
            onClick={async () => {
              if (!(await confirmar({ titulo: 'Remover o acesso?', texto: `${usuario.nome || usuario.email} não vai mais conseguir entrar no sistema.`, botao: 'Remover', perigo: true }))) return
              tentar(() => excluir.mutateAsync(usuario.id))
            }}
          >
            Remover acesso
          </Botao>
        )}
      </div>
    </Folha>
  )
}
