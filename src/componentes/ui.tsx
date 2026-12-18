import { useEdita } from '../lib/permissoes'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`my-2 rounded-[14px] border border-borda bg-cartao/90 px-3.5 py-3 ${className}`}>{children}</div>
}

export function Titulo({ children }: { children: ReactNode }) {
  return <h2 className="mt-5 mb-2 font-titulo text-[19px] font-bold leading-tight text-marrom">{children}</h2>
}

type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: 'cheio' | 'leve'; edita?: boolean }
/** edita: o botão some quando o módulo está em "só vê". */
export function Botao({ variante = 'cheio', className = '', edita, ...p }: BotaoProps) {
  const podeEditar = useEdita()
  if (edita && !podeEditar) return null
  const estilo =
    variante === 'cheio'
      ? 'bg-marrom text-[#fff6ef]'
      : 'border border-borda bg-transparent text-marrom font-semibold'
  return (
    <button
      {...p}
      className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] px-4 py-2.5 text-[15px] font-bold disabled:opacity-50 ${estilo} ${className}`}
    />
  )
}

export function Campo({ rotulo, ...p }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string }) {
  return (
    <label className="block text-sm text-suave">
      {rotulo}
      <input
        {...p}
        className="mt-1 mb-2 block w-full rounded-[10px] border border-borda bg-fundo px-3 py-2.5 text-base text-tinta"
      />
    </label>
  )
}

/** No computador, põe os cartões em duas colunas. No celular, uma. */
export function Grade({ children, colunas = 2 }: { children: ReactNode; colunas?: 2 | 3 }) {
  return <div className={`lg:grid lg:gap-x-3 ${colunas === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>{children}</div>
}

export function Pill({ children, tom }: { children: ReactNode; tom?: 'ok' | 'erro' }) {
  const cor = tom === 'ok' ? 'bg-ok/20 text-ok' : tom === 'erro' ? 'bg-erro/20 text-erro' : 'bg-borda text-tinta'
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-bold ${cor}`}>{children}</span>
}

export function Aviso({ children }: { children: ReactNode }) {
  return <div className="my-2 rounded-[14px] bg-marrom px-3.5 py-3 text-[#fff3ea]">{children}</div>
}
