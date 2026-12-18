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
  // Tamanho padrão só entra quando o className não define o seu (evita conflito de classes).
  const tem = (prefixo: string) => className.split(/\s+/).some((c) => c.startsWith(prefixo))
  const tamanho = [
    !tem('min-h-') && 'min-h-11',
    !tem('px-') && 'px-4',
    !tem('py-') && 'py-2.5',
    !tem('text-[') && !/(^|\s)text-(xs|sm|base|lg)(\s|$)/.test(className) && 'text-[15px]',
    !tem('rounded') && 'rounded-[10px]',
  ].filter(Boolean).join(' ')
  return (
    <button
      {...p}
      className={`inline-flex items-center justify-center gap-1.5 font-bold disabled:opacity-50 ${tamanho} ${estilo} ${className}`}
    />
  )
}

/** Botões e links pequenos, para dentro das linhas das tabelas. */
export const MINI = 'min-h-7 px-2.5 py-1 text-[13px] rounded-lg'
export const WHATS_MINI = 'inline-flex min-h-7 items-center rounded-lg bg-[#25d366] px-2.5 py-1 text-[13px] font-bold text-[#0b2914]'
export const LINK_MINI = 'inline-flex min-h-7 items-center rounded-lg border border-borda px-2.5 py-1 text-[13px] font-semibold text-marrom'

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

/**
 * Tabela em linhas. No computador vira grade com cabeçalho (cols = classe lg:grid-cols-[...]);
 * no celular cada linha é compacta: as células se ajeitam lado a lado.
 */
export function Tabela({ cab, cols, children }: { cab: ReactNode[]; cols: string; children: ReactNode }) {
  return (
    <div className="my-2 overflow-hidden rounded-[14px] border border-borda bg-cartao/90">
      <div className={`hidden gap-3 border-b border-borda px-3.5 py-2 text-xs font-bold tracking-wide text-suave uppercase lg:grid ${cols}`}>
        {cab.map((c, i) => <div key={i}>{c}</div>)}
      </div>
      {children}
    </div>
  )
}

export function Linha({ cols, children, className = '', onClick }: { cols: string; children: ReactNode; className?: string; onClick?: () => void }) {
  const cls = `flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-borda px-3.5 py-2 text-left last:border-0 lg:grid lg:gap-y-0 ${cols} ${className}`
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} hover:bg-borda/40`}>{children}</button>
  ) : (
    <div className={cls}>{children}</div>
  )
}
