import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../state/Auth'

export default function RedefinirSenha() {
  const { user, redefinir, carregando } = useAuth(); const [s, setS] = useState(''); const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false)
  async function enviar(e: FormEvent) { e.preventDefault(); const r = await redefinir(s); setOk(!r); setMsg(r ?? 'Senha atualizada. Você já pode seguir.') }
  if (carregando) return <div className="pagina"><p role="status">Verificando o link…</p></div>
  return (
    <div className="pagina" style={{ maxWidth: 520 }}><h1 style={{ fontSize: '2.4rem' }}>Nova senha</h1>
      {!user ? <p className="aviso">Este link expirou ou já foi usado. <Link to="/entrar">Peça um novo na tela de entrada</Link>.</p> : (
        <form className="cartao" onSubmit={enviar}><div className="campo"><label htmlFor="ns">Nova senha</label><input id="ns" type="password" autoComplete="new-password" minLength={8} required value={s} onChange={(e) => setS(e.target.value)} /></div>
          {msg && <p role={ok ? 'status' : 'alert'} style={{ color: ok ? 'var(--text)' : 'var(--danger-text)' }}>{msg}</p>}
          <button className="primario" type="submit">Salvar senha</button> {ok && <Link className="btn" to="/hoje">Ir para o app</Link>}</form>)}
    </div>
  )
}
