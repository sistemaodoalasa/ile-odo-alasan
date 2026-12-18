export default function Cabecalho({ onConfig }: { onConfig?: () => void }) {
  return (
    <header className="relative px-3 pt-3.5 pb-1.5 text-center">
      <img
        src="/icons/icon-192.png"
        alt="Selo do Ilé Odò Àlasán Àse Ògòdó"
        className="mx-auto h-24 w-24 rounded-full shadow-[0_0_0_4px_var(--card),0_0_0_6px_var(--br)]"
      />
      <h1 className="mt-3 mb-0.5 font-titulo text-[22px] font-bold leading-tight tracking-wide text-marrom">
        Ilé Odò Àlasán Àse Ògòdó
      </h1>
      <p className="m-0 text-sm text-suave">Livro da casa</p>
      {onConfig && (
        <button
          onClick={onConfig}
          aria-label="Configurações"
          className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full text-marrom"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
          </svg>
        </button>
      )}
    </header>
  )
}
