import '@fontsource-variable/fraunces'
import '@fontsource-variable/fraunces/wght-italic.css'
import '@fontsource-variable/newsreader'
import '@fontsource-variable/newsreader/wght-italic.css'
import '@fontsource-variable/dm-sans'
import '@fontsource/dm-mono/400.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import { createRoot } from 'react-dom/client'
import App from './App'
import { tratarRetornoDeAuth } from './lib/supabase'

// PKCE + HashRouter: trocar o ?code= ANTES de montar o roteador.
tratarRetornoDeAuth().finally(() => {
  createRoot(document.getElementById('raiz')!).render(<App />)
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined)
})
