import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePerfil } from '../state/Perfil'

export default function Onboarding() {
  const [p, setP] = useState(0); const nav = useNavigate(); const { atualizarPrefs, atualizarPerfil, prefs } = usePerfil()
  const fim = async () => { await atualizarPerfil({ onboarding: { feito: true } } as never); nav('/hoje') }
  const passos = [
    { t: 'Como é a sua relação com a yoga?', o: [['nova', 'Estou começando'], ['alguma', 'Já pratiquei um pouco'], ['regular', 'Pratico há bastante tempo']], f: (v: string) => atualizarPrefs({ experiencia: v as never }) },
    { t: 'O que você busca por aqui?', o: [['soltar', 'Soltar o corpo'], ['calma', 'Mais calma'], ['estudar', 'Entender a yoga'], ['tudo', 'Um pouco de tudo']], f: (v: string) => atualizarPrefs({ objetivos: [v] }) },
    { t: 'Quanto tempo costuma caber?', o: [['5', '5 minutos'], ['10', '10 minutos'], ['20', '20 minutos'], ['30', '30 minutos']], f: (v: string) => atualizarPrefs({ duracao: +v }) },
  ]
  const s = passos[p]
  return (
    <div className="pagina" style={{ maxWidth: 560 }}><p className="rotulo">passo {p + 1} de 3 · todos podem ser pulados</p><h1 style={{ fontSize: '2.2rem' }}>{s.t}</h1>
      <div className="grade">{s.o.map(([v, r]) => <button key={v} style={{ justifyContent: 'flex-start' }} className={(p === 0 && prefs.experiencia === v) ? 'primario' : ''} onClick={async () => { await s.f(v); p < 2 ? setP(p + 1) : await fim() }}>{r}</button>)}</div>
      <p className="aviso" style={{ marginTop: '1.5rem' }}>O Yogita não é aconselhamento médico. Se sentir dor, tontura ou tiver alguma condição de saúde, procure um profissional.</p>
      <p><button onClick={() => (p < 2 ? setP(p + 1) : fim())}>Pular</button></p></div>
  )
}
