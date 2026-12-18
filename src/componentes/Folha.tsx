import { useEffect, type ReactNode } from 'react'

/** Janela que sobe do rodapé, como no protótipo. Fecha no X, no Esc ou tocando fora. */
export default function Folha({ titulo, onFechar, children }: { titulo: string; onFechar: () => void; children: ReactNode }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => {
      removeEventListener('keydown', tecla)
      document.body.style.overflow = ''
    }
  }, [onFechar])

  return (
    <div
      className="fixed inset-0 z-20 flex items-end justify-center bg-[rgb(30_10_6/0.6)] lg:items-center lg:p-6"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="folha overscroll-contain w-full max-w-[560px] overflow-auto rounded-t-[18px] lg:max-w-[640px] lg:rounded-[18px] lg:shadow-2xl border-t-4 border-marrom bg-cartao px-4 pt-4 pb-[calc(18px+env(safe-area-inset-bottom))]"
      >
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <h3 className="m-0 font-titulo text-[19px] font-bold text-marrom">{titulo}</h3>
          <button onClick={onFechar} aria-label="Fechar" className="-mt-1 grid h-9 w-9 place-items-center rounded-full text-2xl text-suave">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
