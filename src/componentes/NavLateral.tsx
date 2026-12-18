import BotaoTema from './BotaoTema'
import { ABAS, ICONES, IconeConfig, type Aba } from './NavInferior'

/** Menu lateral, só no computador (telas largas). */
export default function NavLateral({ aba, onTroca, ehIya, onSair, abas = ABAS }: { aba: Aba; onTroca: (a: Aba) => void; ehIya: boolean; onSair: () => void; abas?: typeof ABAS }) {
  const item = (ativa: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] ${ativa ? 'bg-white/10 font-extrabold text-white shadow-[inset_3px_0_0_var(--pe)]' : 'font-semibold text-[#e7b79c] hover:bg-white/5'}`

  return (
    <aside className="fixed inset-y-0 left-0 z-10 hidden w-60 flex-col border-r-[3px] border-pessego bg-nav px-3 py-5 lg:flex">
      <div className="mb-5 flex items-center gap-3 px-1">
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-full shadow-[0_0_0_2px_var(--pe)]" />
        <div className="font-titulo text-[15px] leading-tight font-bold text-[#fff3ea]">
          Ilé Odò Àlasán
          <div className="font-corpo text-xs font-normal text-[#e7b79c]">Livro da casa</div>
        </div>
      </div>
      <nav className="flex flex-col gap-1">
        {abas.map((a) => (
          <button key={a.id} onClick={() => onTroca(a.id)} aria-current={aba === a.id ? 'page' : undefined} className={item(aba === a.id)}>
            <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              {ICONES[a.id]}
            </svg>
            {a.rotulo}
          </button>
        ))}
      </nav>
      <div className="mt-auto flex flex-col gap-1 border-t border-white/10 pt-3">
        {ehIya && (
          <button onClick={() => onTroca('config')} className={item(aba === 'config')}>
            <IconeConfig className="h-[21px] w-[21px]" />
            Configurações
          </button>
        )}
        <BotaoTema comTexto className={item(false)} />
        <button onClick={onSair} className={item(false)}>
          <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
          </svg>
          Sair
        </button>
      </div>
    </aside>
  )
}
