import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './lib/auth'
import { avisar } from './lib/avisos'
import { mensagemErro } from './lib/campos'
import Avisos from './componentes/Avisos'
import App from './App'
import './index.css'

// Toda gravação com `meta: { aviso: '...' }` mostra o aviso verde ao dar certo.
// Qualquer gravação que falhar mostra o aviso vermelho com o motivo.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
  mutationCache: new MutationCache({
    onSuccess: (_d, _v, _c, mutation) => {
      const texto = mutation.meta?.aviso
      if (typeof texto === 'string') avisar(texto)
    },
    onError: (err) => avisar('Não foi possível concluir. ' + mensagemErro(err), 'erro'),
  }),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
        <Avisos />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
