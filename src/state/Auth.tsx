import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase, supabaseConfigurado } from '../lib/supabase'
import { sincronizar } from '../lib/sync'
import { db } from '../lib/db'
import { log } from '../lib/logger'

interface Ctx {
  user: User | null; carregando: boolean; configurado: boolean
  entrar(email: string, senha: string): Promise<string | null>
  criar(email: string, senha: string): Promise<string | null>
  sair(): Promise<void>; recuperar(email: string): Promise<string | null>
  redefinir(senha: string): Promise<string | null>; excluirConta(): Promise<string | null>
}
const C = createContext<Ctx>(null as never)
export const useAuth = () => useContext(C)
const neutro = 'Não foi possível concluir. Confira os dados e tente de novo.' // mensagens de erro neutras
const base = () => `${window.location.origin}${import.meta.env.BASE_URL}`

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [carregando, setCarregando] = useState(Boolean(supabase))
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setCarregando(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!user) return
    void sincronizar(user.id)
    const f = () => void sincronizar(user.id)
    window.addEventListener('online', f); const t = setInterval(f, 60000)
    return () => { window.removeEventListener('online', f); clearInterval(t) }
  }, [user])

  const entrar = useCallback(async (email: string, senha: string) => {
    if (!supabase) return 'A conta não está disponível nesta versão.'
    const k = 'yogita.tentativas'; const t = JSON.parse(localStorage.getItem(k) || '{"n":0,"ate":0}')
    if (Date.now() < t.ate) return 'Muitas tentativas. Aguarde um minuto e tente de novo.' // limite no cliente (o servidor também limita)
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) { t.n++; if (t.n >= 5) { t.ate = Date.now() + 60000; t.n = 0 } localStorage.setItem(k, JSON.stringify(t)); log.warn('login falhou'); return 'E-mail ou senha não conferem.' }
    localStorage.removeItem(k); return null
  }, [])
  const criar = useCallback(async (email: string, senha: string) => {
    if (!supabase) return 'A conta não está disponível nesta versão.'
    if (senha.length < 8) return 'Use uma senha com pelo menos 8 caracteres.'
    const { error } = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: `${base()}?tipo=confirmacao`, data: { maior_de_18: true, aceitou_privacidade: new Date().toISOString() } } })
    return error ? neutro : null
  }, [])
  const sair = useCallback(async () => {
    const limpar = (await db.profiles.toArray())[0]?.preferencias?.limpar_ao_sair
    await supabase?.auth.signOut()
    if (limpar) { await Promise.all(db.tables.map((t) => t.clear())) }
  }, [])
  const recuperar = useCallback(async (email: string) => {
    if (!supabase) return 'A conta não está disponível nesta versão.'
    await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${base()}?tipo=recuperacao` })
    return null // sempre neutro: não revela se o e-mail existe
  }, [])
  const redefinir = useCallback(async (senha: string) => {
    if (!supabase) return 'A conta não está disponível nesta versão.'
    if (senha.length < 8) return 'Use uma senha com pelo menos 8 caracteres.'
    const { error } = await supabase.auth.updateUser({ password: senha }); return error ? 'O link pode ter expirado. Peça um novo na tela de entrada.' : null
  }, [])
  const excluirConta = useCallback(async () => {
    if (!supabase) return 'A conta não está disponível nesta versão.'
    const { error } = await supabase.rpc('excluir_minha_conta'); if (error) return neutro
    await Promise.all(db.tables.map((t) => t.clear())); await supabase.auth.signOut(); return null
  }, [])
  const v = useMemo(() => ({ user, carregando, configurado: supabaseConfigurado, entrar, criar, sair, recuperar, redefinir, excluirConta }), [user, carregando, entrar, criar, sair, recuperar, redefinir, excluirConta])
  return <C.Provider value={v}>{children}</C.Provider>
}
