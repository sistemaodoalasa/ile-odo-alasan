import { NOME_TEMA, useTema } from '../lib/tema'

/** Alterna entre tema escuro, claro e automático. */
export default function BotaoTema({ className = '', comTexto = false }: { className?: string; comTexto?: boolean }) {
  const { tema, alternar } = useTema()
  return (
    <button onClick={alternar} aria-label={NOME_TEMA[tema]} title={NOME_TEMA[tema]} className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        {tema === 'escuro' && <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />}
        {tema === 'claro' && (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
        {tema === 'auto' && (
          <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
          </>
        )}
      </svg>
      {comTexto && <span className="text-sm">{tema === 'escuro' ? 'Escuro' : tema === 'claro' ? 'Claro' : 'Automático'}</span>}
    </button>
  )
}
