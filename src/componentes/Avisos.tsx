import { useEffect, useState } from 'react'
import { registrarAvisos, type Pergunta, type Toast } from '../lib/avisos'
import { Botao } from './ui'

/** Desenha os avisos do rodapé e a janela de confirmação. Fica uma vez só, no topo do app. */
export default function Avisos() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [pergunta, setPergunta] = useState<{ p: Pergunta; responder: (sim: boolean) => void } | null>(null)

  useEffect(
    () =>
      registrarAvisos((e) => {
        if (e.tipo === 'toast') {
          setToasts((t) => [...t.slice(-2), e.toast])
          setTimeout(() => setToasts((t) => t.filter((x) => x.id !== e.toast.id)), e.toast.tipo === 'erro' ? 6000 : 2800)
        } else {
          setPergunta({ p: e.pergunta, responder: e.responder })
        }
      }),
    [],
  )

  function responder(sim: boolean) {
    pergunta?.responder(sim)
    setPergunta(null)
  }

  return (
    <>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 lg:bottom-6 lg:pl-60 flex flex-col items-center gap-2 px-3"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`aviso-entra flex max-w-[520px] items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold shadow-lg ${
              t.tipo === 'ok' ? 'border-pessego bg-nav text-[#fff3ea]' : 'border-erro bg-[#5a1015] text-[#ffe6e6]'
            }`}
          >
            <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-sm ${t.tipo === 'ok' ? 'bg-ok text-white' : 'bg-erro text-white'}`}>
              {t.tipo === 'ok' ? '✓' : '!'}
            </span>
            {t.texto}
          </div>
        ))}
      </div>

      {pergunta && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[rgb(30_10_6/0.6)] px-4"
          onClick={(e) => e.target === e.currentTarget && responder(false)}
          onKeyDown={(e) => e.key === 'Escape' && responder(false)}
        >
          <div role="alertdialog" aria-modal="true" aria-label={pergunta.p.titulo} className="aviso-entra w-full max-w-[380px] rounded-[18px] border-t-4 border-marrom bg-cartao p-5 text-center shadow-xl">
            <div className={`mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full text-2xl ${pergunta.p.perigo ? 'bg-erro/15 text-erro' : 'bg-cobre/15 text-cobre'}`}>
              {pergunta.p.perigo ? '!' : '?'}
            </div>
            <h3 className="m-0 font-titulo text-[19px] font-bold text-marrom">{pergunta.p.titulo}</h3>
            {pergunta.p.texto && <p className="mb-0 text-suave">{pergunta.p.texto}</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Botao variante="leve" onClick={() => responder(false)}>Cancelar</Botao>
              <Botao autoFocus className={pergunta.p.perigo ? 'bg-erro' : ''} onClick={() => responder(true)}>
                {pergunta.p.botao ?? 'Confirmar'}
              </Botao>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
