import type { ReactNode } from 'react'

export type Aba = 'inicio' | 'filhos' | 'agenda' | 'festas' | 'financas' | 'buzios' | 'estoque' | 'config'

// Ícones copiados do protótipo da casa.
export const ICONES: Record<Exclude<Aba, 'config'>, ReactNode> = {
  inicio: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  filhos: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16 14.6c2.6-.2 4.7 1.4 5.5 4.4" />
    </>
  ),
  agenda: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  festas: (
    <>
      <path d="M12 3c2.5 3 4 5.2 4 7.5a4 4 0 0 1-8 0C8 8.2 9.5 6 12 3z" />
      <path d="M5 21h14M7 21l1.5-6h7L17 21" />
    </>
  ),
  financas: (
    <>
      <rect x="2.5" y="6" width="19" height="13" rx="2" />
      <circle cx="12" cy="12.5" r="2.8" />
      <path d="M6 9.5v6M18 9.5v6" />
    </>
  ),
  buzios: (
    <>
      <ellipse cx="8" cy="9" rx="3.2" ry="4.6" transform="rotate(-20 8 9)" />
      <path d="M7.4 6.5c.6 1.5.6 3.2 0 5" />
      <ellipse cx="16" cy="15" rx="3.2" ry="4.6" transform="rotate(25 16 15)" />
      <path d="M15.6 12.4c.6 1.6.5 3.3-.2 5" />
    </>
  ),
  estoque: (
    <>
      <path d="M3 8l9-4 9 4-9 4z" />
      <path d="M3 8v8l9 4 9-4V8M12 12v8" />
    </>
  ),
}

export const ABAS: { id: Exclude<Aba, 'config'>; rotulo: string }[] = [
  { id: 'inicio', rotulo: 'Início' },
  { id: 'filhos', rotulo: 'Filhos' },
  { id: 'agenda', rotulo: 'Agenda' },
  { id: 'festas', rotulo: 'Festas' },
  { id: 'financas', rotulo: 'Finanças' },
  { id: 'buzios', rotulo: 'Búzios' },
  { id: 'estoque', rotulo: 'Estoque' },
]

export default function NavInferior({ aba, onTroca, abas = ABAS }: { aba: Aba; onTroca: (a: Aba) => void; abas?: typeof ABAS }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t-[3px] lg:hidden border-pessego bg-nav pb-[env(safe-area-inset-bottom)]">
      {abas.map((a) => {
        const ativa = aba === a.id
        return (
          <button
            key={a.id}
            onClick={() => onTroca(a.id)}
            aria-current={ativa ? 'page' : undefined}
            className={`flex min-h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 text-[11.5px] tracking-tight ${
              ativa ? 'font-extrabold text-white shadow-[inset_0_3px_0_var(--pe)]' : 'font-semibold text-[#e7b79c]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.8">
              {ICONES[a.id]}
            </svg>
            {a.rotulo}
          </button>
        )
      })}
    </nav>
  )
}

export function IconeConfig({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  )
}
