import { lazy, Suspense, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, Link } from 'react-router-dom'
import { AuthProvider, useAuth } from './state/Auth'
import { PerfilProvider } from './state/Perfil'
import { Shell } from './components/Shell'

const p = <T extends object>(f: () => Promise<{ default: React.ComponentType<T> }>) => lazy(f)
const Sobre = p(() => import('./pages/Sobre')), Entrar = p(() => import('./pages/Entrar')), Redefinir = p(() => import('./pages/RedefinirSenha'))
const Hoje = p(() => import('./pages/Hoje')), Estudio = p(() => import('./pages/Estudio')), Jardim = p(() => import('./pages/Jardim')), Ficha = p(() => import('./pages/Ficha'))
const Respirar = p(() => import('./pages/Respirar')), Conhecimento = p(() => import('./pages/Conhecimento')), Jornada = p(() => import('./pages/Jornada')), Perfil = p(() => import('./pages/Perfil'))
const Diagnostico = p(() => import('./pages/Diagnostico')), Onboarding = p(() => import('./pages/Onboarding'))
const Capitulo = lazy(() => import('./pages/Conhecimento').then((m) => ({ default: m.CapituloPagina })))
const Privacidade = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Privacidade }))), Creditos = lazy(() => import('./pages/Legal').then((m) => ({ default: m.Creditos }))), NaoEncontrada = lazy(() => import('./pages/Legal').then((m) => ({ default: m.NaoEncontrada })))

/** Estúdio e Jornada exigem conta quando o servidor está configurado. */
function Protegida({ children, nome }: { children: ReactNode; nome: string }) {
  const { user, carregando, configurado } = useAuth()
  if (carregando) return <div className="pagina"><p role="status">Carregando…</p></div>
  if (configurado && !user) return <div className="pagina"><h1>{nome}</h1><p>Esta área guarda o seu caminho e precisa de uma conta para sincronizar entre aparelhos. O Jardim e o Conhecimento continuam abertos para você.</p><div className="linha"><Link className="btn primario" to="/entrar?modo=criar">Criar conta</Link><Link className="btn" to="/entrar">Entrar</Link></div></div>
  return <>{children}</>
}
function Inicio() { const { user, carregando } = useAuth(); if (carregando) return null; return <Navigate to={user ? '/hoje' : '/sobre'} replace /> }

export default function App() {
  return (
    <AuthProvider><PerfilProvider><HashRouter>
      <Suspense fallback={<div className="pagina"><p role="status">Carregando…</p></div>}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/sobre" element={<Sobre />} /><Route path="/entrar" element={<Entrar />} /><Route path="/redefinir-senha" element={<Redefinir />} />
          <Route element={<Shell />}>
            <Route path="/hoje" element={<Hoje />} /><Route path="/boas-vindas" element={<Onboarding />} />
            <Route path="/estudio" element={<Protegida nome="Estúdio"><Estudio /></Protegida>} /><Route path="/jornada" element={<Protegida nome="Jornada"><Jornada /></Protegida>} />
            <Route path="/jardim" element={<Jardim />} /><Route path="/jardim/:slug" element={<Ficha />} /><Route path="/respirar" element={<Respirar />} />
            <Route path="/conhecimento" element={<Conhecimento />} /><Route path="/conhecimento/:slug" element={<Capitulo />} /><Route path="/perfil" element={<Perfil />} />
            <Route path="/privacidade" element={<Privacidade />} /><Route path="/creditos" element={<Creditos />} /><Route path="/diagnostico" element={<Diagnostico />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter></PerfilProvider></AuthProvider>
  )
}
