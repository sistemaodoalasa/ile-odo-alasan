import { useEdita } from '../lib/permissoes'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { Campo, Valores } from '../lib/campos'
import { limpar, mensagemErro } from '../lib/campos'
import { confirmar } from '../lib/avisos'
import Folha from './Folha'
import { Botao } from './ui'

type Props = {
  titulo: string
  campos: Campo[]
  inicial?: Valores
  onSalvar: (v: Valores) => Promise<void> | void
  onExcluir?: () => Promise<void> | void
  onFechar: () => void
}

const input = 'mt-1 mb-2 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base text-tinta'

/** Formulário genérico desenhado a partir de uma lista de campos. */
export default function Formulario({ titulo, campos, inicial = {}, onSalvar, onExcluir, onFechar }: Props) {
  const [v, setV] = useState<Valores>(() => {
    const o: Valores = {}
    for (const c of campos) o[c.k] = inicial[c.k] ?? (c.tipo === 'multi' ? [] : c.tipo === 'sim' ? false : '')
    return o
  })
  const edita = useEdita()
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const muda = (k: string, x: unknown) => setV((a) => ({ ...a, [k]: x }))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const falta = campos.find((c) => c.obrigatorio && !String(v[c.k] ?? '').trim())
    if (falta) return setErro(`Preencha: ${falta.rotulo}`)
    setErro('')
    setOcupado(true)
    try {
      await onSalvar(limpar(campos, v))
      onFechar()
    } catch (err) {
      setErro('Não foi possível salvar. ' + mensagemErro(err))
    } finally {
      setOcupado(false)
    }
  }

  async function excluir() {
    if (!(await confirmar({ titulo: 'Excluir?', texto: `${titulo}. Isso não pode ser desfeito.`, botao: 'Excluir', perigo: true }))) return
    setOcupado(true)
    try {
      await onExcluir?.()
      onFechar()
    } catch (err) {
      setErro('Não foi possível excluir. ' + mensagemErro(err))
      setOcupado(false)
    }
  }

  return (
    <Folha titulo={titulo} onFechar={onFechar}>
      <form onSubmit={enviar} noValidate>
        {!edita && <p className="mt-0 rounded-[10px] bg-borda px-3 py-2 text-sm">Você só tem permissão para ver este módulo.</p>}
        <fieldset disabled={!edita} className="m-0 min-w-0 border-0 p-0">
        {campos.map((c) => (
          <div key={c.k}>
            {c.secao && <div className="mt-3.5 mb-1 border-t border-borda pt-2.5 font-titulo text-[15px] font-bold text-marrom">{c.secao}</div>}
            <CampoForm c={c} valor={v[c.k]} muda={(x) => muda(c.k, x)} />
          </div>
        ))}
        </fieldset>
        {erro && <p className="text-sm text-erro">{erro}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {edita && <Botao type="submit" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</Botao>}
          <Botao type="button" variante="leve" onClick={onFechar}>{edita ? 'Cancelar' : 'Fechar'}</Botao>
          {edita && onExcluir && (
            <Botao type="button" onClick={excluir} disabled={ocupado} className="ml-auto bg-erro">
              Excluir
            </Botao>
          )}
        </div>
      </form>
    </Folha>
  )
}

function CampoForm({ c, valor, muda }: { c: Campo; valor: unknown; muda: (x: unknown) => void }) {
  const id = 'f_' + c.k
  const rotulo = (
    <>
      {c.rotulo}
      {c.obrigatorio && ' *'}
      {c.dica && <span className="block text-xs">{c.dica}</span>}
    </>
  )
  const txt = valor == null ? '' : String(valor)

  switch (c.tipo) {
    case 'sim':
      return (
        <label className="my-2 flex items-center gap-2.5 text-base text-tinta">
          <input type="checkbox" className="h-[22px] w-[22px] accent-[var(--br)]" checked={!!valor} onChange={(e) => muda(e.target.checked)} />
          {c.rotulo}
        </label>
      )
    case 'multi': {
      const lista = Array.isArray(valor) ? (valor as string[]) : []
      return (
        <fieldset className="mb-2 border-0 p-0">
          <legend className="text-sm text-suave">{rotulo}</legend>
          <div className="mt-1 grid grid-cols-2 gap-x-2 rounded-[10px] border border-borda px-2.5 py-1.5">
            {c.opcoes?.map((o) => (
              <label key={o} className="my-1 flex items-center gap-2 text-[15px]">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-[var(--br)]"
                  checked={lista.includes(o)}
                  onChange={(e) => muda(e.target.checked ? [...lista, o] : lista.filter((x) => x !== o))}
                />
                {o}
              </label>
            ))}
          </div>
        </fieldset>
      )
    }
    case 'escolha':
      return (
        <label htmlFor={id} className="block text-sm text-suave">
          {rotulo}
          <select id={id} className={input} value={txt} onChange={(e) => muda(e.target.value)}>
            <option value="">—</option>
            {c.opcoes?.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      )
    case 'lista':
      return <CampoLista id={id} rotulo={rotulo} opcoes={c.opcoes ?? []} valor={txt} muda={muda} />
    case 'area':
      return (
        <label htmlFor={id} className="block text-sm text-suave">
          {rotulo}
          <textarea id={id} rows={3} className={input} value={txt} onChange={(e) => muda(e.target.value)} />
        </label>
      )
    default:
      return (
        <label htmlFor={id} className="block text-sm text-suave">
          {rotulo}
          <input
            id={id}
            className={input}
            type={c.tipo === 'data' ? 'date' : c.tipo === 'mes' ? 'month' : c.tipo === 'hora' ? 'time' : c.tipo === 'tel' ? 'tel' : c.tipo === 'senha' ? 'password' : 'text'}
            autoComplete={c.tipo === 'senha' ? 'new-password' : undefined}
            inputMode={c.tipo === 'numero' ? 'decimal' : undefined}
            value={c.tipo === 'data' ? txt.slice(0, 10) : txt}
            onChange={(e) => muda(e.target.value)}
          />
        </label>
      )
  }
}

/**
 * Lista com opção de digitar outro valor. Usa o seletor nativo (no celular abre a roleta
 * ou a lista do sistema, e não sugestões em cima do teclado).
 */
function CampoLista({ id, rotulo, opcoes, valor, muda }: { id: string; rotulo: ReactNode; opcoes: string[]; valor: string; muda: (x: unknown) => void }) {
  const [digitando, setDigitando] = useState(!!valor && !opcoes.includes(valor))
  return (
    <label htmlFor={id} className="block text-sm text-suave">
      {rotulo}
      {digitando ? (
        <span className="flex items-center gap-2">
          <input id={id} className={input} value={valor} autoFocus onChange={(e) => muda(e.target.value)} />
          <button type="button" className="mb-2 shrink-0 text-sm font-semibold text-marrom underline" onClick={() => { muda(''); setDigitando(false) }}>
            Ver lista
          </button>
        </span>
      ) : (
        <select
          id={id}
          className={input}
          value={valor}
          onChange={(e) => {
            if (e.target.value === OUTRO) {
              muda('')
              setDigitando(true)
            } else muda(e.target.value)
          }}
        >
          <option value="">—</option>
          {opcoes.map((o) => <option key={o}>{o}</option>)}
          <option value={OUTRO}>Outro (digitar)…</option>
        </select>
      )}
    </label>
  )
}

const OUTRO = '__outro__'
