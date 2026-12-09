import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../state/Auth'

export default function Entrar() {
  const { user, entrar, criar, recuperar, configurado } = useAuth(); const nav = useNavigate()
  const [q] = useSearchParams(); const [modo, setModo] = useState<'entrar' | 'criar' | 'recuperar'>(q.get('modo') === 'criar' ? 'criar' : 'entrar')
  const [email, setEmail] = useState(''); const [senha, setSenha] = useState(''); const [maior, setMaior] = useState(false); const [priv, setPriv] = useState(false)
  const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false); const [ocupado, setOcupado] = useState(false)
  if (user) return <Navigate to="/hoje" replace />
  async function enviar(e: FormEvent) {
    e.preventDefault(); setMsg(''); setOcupado(true)
    let r: string | null = null
    if (modo === 'entrar') { r = await entrar(email, senha); if (!r) nav('/hoje') }
    else if (modo === 'criar') {
      if (!maior || !priv) r = 'Para criar a conta, confirme que você tem 18 anos ou mais e aceite a política de privacidade.'
      else { r = await criar(email, senha); if (!r) { setOk(true); setMsg('Enviamos um e-mail para confirmar o cadastro. Depois é só entrar.') } }
    } else { r = await recuperar(email); if (!r) { setOk(true); setMsg('Se este e-mail tiver uma conta, enviamos um link para redefinir a senha.') } }
    if (r) { setOk(false); setMsg(r) }
    setOcupado(false)
  }
  return (
    <div className="pagina" style={{ maxWidth: 520 }}>
      <p className="rotulo">{modo === 'criar' ? 'nº 01 · criar conta' : modo === 'recuperar' ? 'recuperar senha' : 'entrar'}</p>
      <h1 style={{ fontSize: '2.6rem' }}>{modo === 'criar' ? 'Bem-vinda, bem-vindo' : modo === 'recuperar' ? 'Vamos recuperar o acesso' : 'Que bom ver você'}</h1>
      {!configurado && <p className="aviso">Esta versão está sem conexão com o servidor de contas. Você pode usar o app normalmente: tudo fica salvo neste aparelho. <Link to="/hoje">Continuar sem conta</Link></p>}
      <form onSubmit={enviar} className="cartao" noValidate>
        <div className="campo"><label htmlFor="email">E-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {modo !== 'recuperar' && <div className="campo"><label htmlFor="senha">Senha</label><input id="senha" type="password" autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} required minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} aria-describedby="dica" /><p id="dica" className="suave" style={{ fontSize: '.9rem', margin: '.3rem 0 0' }}>Pelo menos 8 caracteres.</p></div>}
        {modo === 'criar' && <>
          <div className="campo"><label style={{ display: 'flex', gap: '.6rem', alignItems: 'flex-start' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={maior} onChange={(e) => setMaior(e.target.checked)} />Tenho 18 anos ou mais.</label></div>
          <div className="campo"><label style={{ display: 'flex', gap: '.6rem', alignItems: 'flex-start' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={priv} onChange={(e) => setPriv(e.target.checked)} /><span>Li e aceito a <Link to="/privacidade">política de privacidade</Link>.</span></label></div></>}
        {msg && <p role={ok ? 'status' : 'alert'} style={{ color: ok ? 'var(--text)' : 'var(--danger-text)', fontWeight: 600 }}>{msg}</p>}
        <button className="primario" type="submit" disabled={ocupado || !configurado}>{modo === 'criar' ? 'Criar conta' : modo === 'recuperar' ? 'Enviar link' : 'Entrar'}</button>
      </form>
      <p className="linha" style={{ marginTop: '1rem' }}>
        {modo !== 'entrar' && <button onClick={() => setModo('entrar')}>Já tenho conta</button>}
        {modo !== 'criar' && <button onClick={() => setModo('criar')}>Criar conta</button>}
        {modo === 'entrar' && <button onClick={() => setModo('recuperar')}>Esqueci a senha</button>}
        <Link to="/sobre">Voltar à apresentação</Link>
      </p>
    </div>
  )
}
