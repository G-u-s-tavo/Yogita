import { useState } from 'react'
import { salvar } from '../lib/db'
import type { Checkin as C } from '../lib/types'
import { useAuth } from '../state/Auth'

const HUMORES = ['calma', 'cansaço', 'leveza', 'inquietação', 'tristeza', 'alegria', 'tensão', 'neutro']
const NIV = ['muito baixa', 'baixa', 'média', 'boa', 'muito boa']
export function CheckinForm({ onSalvo }: { onSalvo?: (c: C) => void }) {
  const { user } = useAuth(); const [e, setE] = useState(3); const [c, setC] = useState(3); const [h, setH] = useState<string[]>([]); const [nota, setNota] = useState(''); const [ok, setOk] = useState(false)
  async function enviar() {
    const r = await salvar<C>('checkins', { quando: new Date().toISOString(), energia: e, conforto: c, humor: h.join(', '), areas_atencao: [], nota } as never, user?.id)
    setOk(true); onSalvo?.(r); setNota('')
  }
  const esc = (nome: string, v: number, set: (n: number) => void) => (
    <fieldset className="campo" style={{ border: 0, padding: 0, margin: '0 0 1rem' }}><legend style={{ font: '500 .9rem var(--font-ui)' }}>{nome}: <strong>{NIV[v - 1]}</strong></legend>
      <div className="linha" role="radiogroup">{[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={v === n} aria-label={`${nome} ${n} de 5, ${NIV[n - 1]}`} className={v === n ? 'primario' : ''} onClick={() => set(n)}>{n}</button>)}</div></fieldset>)
  return (
    <section className="cartao" aria-labelledby="ck"><h2 id="ck" style={{ fontSize: '1.4rem' }}>Como você está agora?</h2>
      {esc('Energia', e, setE)}{esc('Conforto do corpo', c, setC)}
      <p className="rotulo" id="hum">Humor, em palavras (opcional)</p>
      <div className="linha" role="group" aria-labelledby="hum" style={{ marginBottom: '1rem' }}>{HUMORES.map((x) => <button key={x} aria-pressed={h.includes(x)} className={`chip ${h.includes(x) ? '' : 'agua'}`} style={{ minHeight: 44 }} onClick={() => setH((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))}>{x}</button>)}</div>
      <div className="campo"><label htmlFor="nk">Nota (opcional)</label><textarea id="nk" rows={2} value={nota} onChange={(ev) => setNota(ev.target.value)} /></div>
      <button className="primario" onClick={enviar}>Registrar</button>{ok && <span role="status" style={{ marginLeft: '.8rem' }}>Registrado.</span>}
    </section>
  )
}
