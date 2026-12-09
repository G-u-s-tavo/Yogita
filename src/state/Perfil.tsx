import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { db, salvar } from '../lib/db'
import { useLive, useReduzMovimento } from '../lib/hooks'
import { PREFS_PADRAO, type Preferencias, type Profile } from '../lib/types'
import { useAuth } from './Auth'

interface Ctx { perfil: Profile | undefined; prefs: Preferencias; reduzMovimento: boolean; atualizarPrefs(p: Partial<Preferencias>): Promise<void>; atualizarPerfil(p: Partial<Profile>): Promise<void> }
const C = createContext<Ctx>(null as never)
export const usePerfil = () => useContext(C)

export function PerfilProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const perfil = useLive(() => db.profiles.toCollection().first(), undefined)
  const prefs = { ...PREFS_PADRAO, ...(perfil?.preferencias ?? {}) }
  const reduzMovimento = useReduzMovimento(prefs.reduzir_movimento)
  useEffect(() => {
    const r = document.documentElement
    r.dataset.tema = perfil?.tema ?? 'auto'; r.dataset.reduzir = reduzMovimento ? '1' : '0'; r.style.setProperty('--text-scale', String(prefs.tamanho_texto / 100))
  }, [perfil?.tema, reduzMovimento, prefs.tamanho_texto])
  const garantir = async () => perfil ?? (await salvar<Profile>('profiles', { id: user?.id ?? 'local', nome: '', avatar_path: null, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, idioma: 'pt-BR', tema: 'auto', onboarding: {}, preferencias: PREFS_PADRAO } as never, user?.id))
  const v: Ctx = {
    perfil, prefs, reduzMovimento,
    atualizarPrefs: async (p) => { const b = await garantir(); await salvar<Profile>('profiles', { id: b.id, preferencias: { ...PREFS_PADRAO, ...b.preferencias, ...p } } as never, user?.id) },
    atualizarPerfil: async (p) => { const b = await garantir(); await salvar<Profile>('profiles', { id: b.id, ...p } as never, user?.id) },
  }
  return <C.Provider value={v}>{children}</C.Provider>
}
