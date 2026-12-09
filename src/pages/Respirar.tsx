import { useState } from 'react'
import { useTecnicas } from '../lib/useConteudo'
import { BreathCircle, type Padrao } from '../components/BreathCircle'
import { usePerfil } from '../state/Perfil'

export default function Respirar() {
  const tecnicas = useTecnicas(); const { prefs, reduzMovimento, atualizarPrefs } = usePerfil()
  const [sel, setSel] = useState<string>('respiracao-completa'); const [ativo, setAtivo] = useState(false); const [mostrarOcultas, setMostrar] = useState(false); const [confirmando, setConf] = useState(false)
  const [pad, setPad] = useState<Padrao>([4, 0, 6, 0]); const [livre, setLivre] = useState(5); const [cron, setCron] = useState<number | null>(null)
  const t = tecnicas.find((x) => x.slug === sel)
  const escolher = (slug: string) => { setSel(slug); setAtivo(false); const p = tecnicas.find((x) => x.slug === slug)?.padrao; if (p) setPad(p) }
  const lista = (tipo: string) => tecnicas.filter((x) => x.tipo === tipo && (mostrarOcultas || !x.oculta_por_padrao))
  const ajusta = (i: number, v: number) => setPad((p) => p.map((x, k) => (k === i ? v : x)) as Padrao)
  return (
    <div className="pagina">
      <p className="rotulo">nº 05 · respirar e meditar</p><h1>Respirar e meditar</h1>
      <div className="grade g2" style={{ alignItems: 'start' }}>
        <section className={`cartao meditacao-fundo recorte ${reduzMovimento ? 'estatica' : ''}`} aria-labelledby="pr" style={{ padding: '2rem 1.2rem' }}>
          <h2 id="pr" className="centro">{t?.nome ?? 'Escolha uma técnica'}</h2>
          {t?.tipo === 'pranayama' && t.padrao ? (<>
            <BreathCircle padrao={pad} ativo={ativo} reduzMovimento={reduzMovimento} audio={prefs.audio} haptico={prefs.haptico} />
            <div className="linha" style={{ justifyContent: 'center', marginTop: '1rem' }}><button className="primario" onClick={() => setAtivo((a) => !a)}>{ativo ? 'Parar' : 'Começar'}</button></div>
            <details style={{ marginTop: '1rem' }}><summary style={{ minHeight: 44, cursor: 'pointer' }}>Ajustar tempos (segundos)</summary>
              <div className="grade g2">{['Inspira', 'Retém', 'Expira', 'Descansa'].map((n, i) => <div key={n} className="campo"><label htmlFor={`p${i}`}>{n}</label><input id={`p${i}`} type="number" min={i === 1 || i === 3 ? 0 : 2} max={i === 1 || i === 3 ? 4 : 10} value={pad[i]} onChange={(e) => ajusta(i, Math.max(0, Math.min(i === 1 || i === 3 ? 4 : 10, +e.target.value || 0)))} /></div>)}</div>
              <p className="suave">Retenções longas não são oferecidas por padrão. Estes tempos são só ajustes de conforto.</p></details>
            <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center', marginTop: '.8rem' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.audio} onChange={(e) => atualizarPrefs({ audio: e.target.checked })} />Sino suave (som)</label>
            <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}><input type="checkbox" style={{ width: 24, minHeight: 24 }} checked={prefs.haptico} onChange={(e) => atualizarPrefs({ haptico: e.target.checked })} />Vibração leve</label></>)
            : t ? <div className="centro"><p style={{ maxWidth: '40ch', margin: '0 auto' }}>{t.descricao}.</p><p className="suave">Use o cronômetro livre ao lado para o tempo que quiser.</p></div> : null}
          {t?.cuidado && <p className="aviso">{t.cuidado}</p>}
        </section>
        <div>
          <section className="cartao" aria-labelledby="cl" style={{ marginBottom: '1rem' }}><h2 id="cl" style={{ fontSize: '1.3rem' }}>Cronômetro livre</h2>
            <div className="linha"><label htmlFor="lv" className="sr-only">Minutos</label><input id="lv" type="number" min={1} max={60} value={livre} onChange={(e) => setLivre(Math.max(1, Math.min(60, +e.target.value || 1)))} style={{ width: 90 }} /><span>min</span><button className="primario" onClick={() => setCron(livre * 60)}>Iniciar</button></div>
            {cron != null && <Cron seg={cron} onFim={() => setCron(null)} />}</section>
          <section className="cartao" aria-labelledby="pn"><h2 id="pn" style={{ fontSize: '1.3rem' }}>Pranayama</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>{lista('pranayama').map((x) => <li key={x.slug}><button aria-pressed={sel === x.slug} style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 6 }} className={sel === x.slug ? 'primario' : ''} onClick={() => escolher(x.slug)}>{x.nome}{x.oculta_por_padrao ? ' (cuidado)' : ''}</button></li>)}</ul>
            {!mostrarOcultas && <button onClick={() => setConf(true)}>Mostrar técnicas vigorosas ou com retenção</button>}
            {confirmando && <div role="alertdialog" aria-labelledby="av" className="aviso" style={{ marginTop: '.8rem' }}><p id="av"><strong>Antes de continuar.</strong> Respirações vigorosas e retenções prolongadas não são pontos de partida: podem causar tontura ou mal-estar e não devem ser forçadas. Aqui elas aparecem só para estudo.</p>
              <div className="linha"><button className="primario" onClick={() => { setMostrar(true); setConf(false) }}>Entendi, mostrar</button><button onClick={() => setConf(false)}>Cancelar</button></div></div>}</section>
          <section className="cartao" aria-labelledby="md" style={{ marginTop: '1rem' }}><h2 id="md" style={{ fontSize: '1.3rem' }}>Meditações</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>{lista('meditacao').map((x) => <li key={x.slug}><button aria-pressed={sel === x.slug} style={{ width: '100%', justifyContent: 'flex-start', marginBottom: 6, textAlign: 'left' }} className={sel === x.slug ? 'primario' : ''} onClick={() => escolher(x.slug)}>{x.nome}</button></li>)}</ul></section>
        </div>
      </div>
    </div>
  )
}
function Cron({ seg, onFim }: { seg: number; onFim: () => void }) {
  const [r, setR] = useState(seg); const [p, setP] = useState(false)
  useEffectTick(r, p, setR, onFim)
  return <p role="timer" style={{ fontFamily: 'var(--font-mono)', fontSize: '2rem' }}>{Math.floor(r / 60)}:{String(r % 60).padStart(2, '0')} <button onClick={() => setP(!p)}>{p ? 'Continuar' : 'Pausar'}</button> <button onClick={onFim}>Parar</button></p>
}
import { useEffect } from 'react'
function useEffectTick(r: number, p: boolean, setR: (f: (x: number) => number) => void, fim: () => void) {
  useEffect(() => { if (p) return; if (r <= 0) { fim(); return } const t = setTimeout(() => setR((x) => x - 1), 1000); return () => clearTimeout(t) }, [r, p]) // eslint-disable-line react-hooks/exhaustive-deps
}
