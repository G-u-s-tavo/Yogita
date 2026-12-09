import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabaseConfigurado = Boolean(url && key)
// Só a chave anon (publicável). PKCE: o link do e-mail volta com ?code= na query, não no hash.
export const supabase = supabaseConfigurado
  ? createClient(url!, key!, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : null

/** Troca o ?code= (PKCE) por sessão ANTES de montar o roteador; depois navega para a rota certa. */
export async function tratarRetornoDeAuth(): Promise<void> {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (!code || !supabase) return
  const alvo = params.get('tipo') === 'recuperacao' || window.location.hash.includes('redefinir') ? '#/redefinir-senha' : '#/hoje'
  try { await supabase.auth.exchangeCodeForSession(code) } catch { /* link expirado: a tela de redefinição explica */ }
  const limpa = window.location.pathname + alvo
  window.history.replaceState({}, '', limpa)
}
