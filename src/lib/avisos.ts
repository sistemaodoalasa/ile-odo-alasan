/**
 * Avisos e confirmações que podem ser chamados de qualquer lugar (inclusive fora de componentes).
 * O componente <Avisos/> registra o ouvinte e desenha tudo.
 */

export type Toast = { id: number; texto: string; tipo: 'ok' | 'erro' }

export type Pergunta = {
  titulo: string
  texto?: string
  botao?: string // texto do botão de confirmar
  perigo?: boolean // botão vermelho (excluir, desfazer)
}

type Evento = { tipo: 'toast'; toast: Toast } | { tipo: 'pergunta'; pergunta: Pergunta; responder: (sim: boolean) => void }

let ouvinte: ((e: Evento) => void) | null = null
let seq = 0

export function registrarAvisos(fn: (e: Evento) => void) {
  ouvinte = fn
  return () => {
    if (ouvinte === fn) ouvinte = null
  }
}

/** Mostra um aviso no rodapé por alguns segundos. */
export function avisar(texto: string, tipo: 'ok' | 'erro' = 'ok') {
  ouvinte?.({ tipo: 'toast', toast: { id: ++seq, texto, tipo } })
}

/** Abre a janela de confirmação. Resolve true se a pessoa confirmar. */
export function confirmar(pergunta: Pergunta): Promise<boolean> {
  if (!ouvinte) return Promise.resolve(window.confirm(pergunta.titulo))
  return new Promise((responder) => ouvinte?.({ tipo: 'pergunta', pergunta, responder }))
}
