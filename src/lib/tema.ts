import { useState } from 'react'

export type Tema = 'escuro' | 'claro' | 'auto'

const CHAVE = 'tema'
const PADRAO: Tema = 'escuro'

export function lerTema(): Tema {
  try {
    const t = localStorage.getItem(CHAVE)
    return t === 'claro' || t === 'escuro' || t === 'auto' ? t : PADRAO
  } catch {
    return PADRAO
  }
}

/** Aplica o tema na página. "auto" segue o aparelho. */
export function aplicarTema(t: Tema) {
  const raiz = document.documentElement
  if (t === 'auto') delete raiz.dataset.tema
  else raiz.dataset.tema = t
  try {
    localStorage.setItem(CHAVE, t)
  } catch {
    /* navegador sem armazenamento: vale só nesta visita */
  }
}

const PROXIMO: Record<Tema, Tema> = { escuro: 'claro', claro: 'auto', auto: 'escuro' }
export const NOME_TEMA: Record<Tema, string> = { escuro: 'Tema escuro', claro: 'Tema claro', auto: 'Tema automático (segue o aparelho)' }

export function useTema() {
  const [tema, setTema] = useState<Tema>(lerTema)
  const alternar = () => {
    const n = PROXIMO[tema]
    aplicarTema(n)
    setTema(n)
  }
  return { tema, alternar }
}
