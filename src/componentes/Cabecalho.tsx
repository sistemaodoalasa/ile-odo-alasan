import BotaoTema from './BotaoTema'
import { IconeConfig } from './NavInferior'

/** Cabeçalho com o selo. Dentro do app, no computador, some (o menu lateral faz o papel dele). */
export default function Cabecalho({ onConfig, escondeNoPc = false }: { onConfig?: () => void; escondeNoPc?: boolean }) {
  return (
    <header className={`relative px-3 pt-3.5 pb-1.5 text-center ${escondeNoPc ? 'lg:hidden' : ''}`}>
      <BotaoTema className="absolute top-3 left-3 grid h-11 w-11 place-items-center rounded-full text-marrom" />
      <img
        src="/icons/icon-192.png"
        alt="Selo do Ilé Odò Àlasán Àse Ògòdó"
        className="mx-auto h-24 w-24 rounded-full shadow-[0_0_0_4px_var(--card),0_0_0_6px_var(--br)]"
      />
      <h1 className="mt-3 mb-0.5 font-titulo text-[22px] font-bold leading-tight tracking-wide text-marrom">Ilé Odò Àlasán Àse Ògòdó</h1>
      <p className="m-0 text-sm text-suave">Livro da casa</p>
      {onConfig && (
        <button onClick={onConfig} aria-label="Configurações" className="absolute top-3 right-3 grid h-11 w-11 place-items-center rounded-full text-marrom">
          <IconeConfig />
        </button>
      )}
    </header>
  )
}
