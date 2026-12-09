import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { aoMudarSync, estadoSync, type EstadoSync } from '../lib/sync'
import { useAuth } from '../state/Auth'
import { ErrorBoundary } from './ErrorBoundary'
import { supabaseConfigurado } from '../lib/supabase'

const I = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
const ITENS = [
  { to: '/hoje', rotulo: 'Hoje', d: 'M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18M12 8a4 4 0 100 8 4 4 0 000-8z' },
  { to: '/estudio', rotulo: 'Estúdio', d: 'M4 6h16M4 12h10M4 18h16' },
  { to: '/jardim', rotulo: 'Jardim', d: 'M12 21V10M12 10c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z' },
  { to: '/respirar', rotulo: 'Respirar', d: 'M3 12c3-6 6-6 9 0s6 6 9 0' },
  { to: '/jornada', rotulo: 'Jornada', d: 'M4 19c4-1 3-8 8-8s3-7 8-7' },
]
const MAIS = [{ to: '/conhecimento', rotulo: 'Saber', d: 'M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3V4zM8 20V7' }, { to: '/perfil', rotulo: 'Perfil', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-5 15-5 16 0' }]

function Selo() {
  const [e, setE] = useState<EstadoSync>(estadoSync()); const { user } = useAuth()
  useEffect(() => aoMudarSync(setE), [])
  const txt = !user ? 'Salvo neste aparelho' : e === 'sincronizado' ? 'Sincronizado' : e === 'sincronizando' ? 'Sincronizando…' : 'Salvo neste aparelho'
  return <span className="status" role="status"><span className="st-lg">{txt}</span><span className="st-sm">{txt.replace('Salvo neste aparelho', 'No aparelho')}</span></span>
}

export function Shell() {
  const loc = useLocation(); const { user } = useAuth()
  useEffect(() => { document.getElementById('principal')?.focus(); window.scrollTo(0, 0) }, [loc.pathname])
  return (
    <div className="app">
      <a className="skip" href="#principal" onClick={(e) => { e.preventDefault(); document.getElementById('principal')?.focus() }}>Pular para o conteúdo</a>
      <nav className="nav" aria-label="Principal">
        {ITENS.map((i) => <NavLink key={i.to} to={i.to}><I d={i.d} /><span>{i.rotulo}</span></NavLink>)}
        {MAIS.map((i) => <NavLink key={i.to} to={i.to} className="so-menu"><I d={i.d} /><span>{i.rotulo}</span></NavLink>)}
      </nav>
      <div>
        <header className="topo">
          <Link to="/hoje" className="marca-logo">Yogita</Link>
          <div className="linha"><Selo />
            <Link className="btn so-mobile" to="/conhecimento" style={{ minHeight: 44 }}>Saber</Link>
            {user || !supabaseConfigurado ? <Link className="btn so-mobile" to="/perfil">Perfil</Link> : <Link className="btn primario" to="/entrar">Entrar</Link>}
          </div>
        </header>
        <main id="principal" tabIndex={-1} style={{ outline: 'none' }}><ErrorBoundary key={loc.pathname}><Outlet /></ErrorBoundary></main>
      </div>
      <aside className="painel" aria-label="Contexto"><Contexto /></aside>
    </div>
  )
}
function Contexto() {
  return (<div><p className="rotulo">Um lembrete</p><p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: '1.3rem' }}>Você pode começar pelo que for mais leve hoje. Não há ritmo certo.</p>
    <p className="aviso">O Yogita não é aconselhamento médico. Diante de dor, lesão ou condição de saúde, procure um profissional.</p></div>)
}
export const SoMobile = () => null
