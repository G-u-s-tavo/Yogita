import { useEffect, useRef, useState } from 'react'

export type Padrao = [number, number, number, number] // inspira, retém, expira, retém (segundos)
const ROT = ['Inspire devagar', 'Segure com suavidade', 'Solte o ar devagar', 'Descanse sem ar']

function sino(ctx: AudioContext) { // síntese Web Audio, sem arquivos de terceiros
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 528
  g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2)
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 2.3)
}

/** Círculo respiratório. Sempre acompanhado de instrução textual; sem movimento se a pessoa preferir. */
export function BreathCircle({ padrao, ativo, reduzMovimento, audio, haptico }: { padrao: Padrao; ativo: boolean; reduzMovimento: boolean; audio?: boolean; haptico?: boolean }) {
  const forma = useRef<HTMLDivElement>(null)
  const [fase, setFase] = useState(0); const [resta, setResta] = useState(padrao[0])
  const ctx = useRef<AudioContext | null>(null)
  useEffect(() => {
    if (!ativo) { setFase(0); setResta(padrao[0]); return }
    let i = 0, cancel = false, t: ReturnType<typeof setTimeout>, tick: ReturnType<typeof setInterval>
    const passo = () => {
      if (cancel) return
      if (document.hidden) { t = setTimeout(passo, 500); return } // pausa com a aba oculta
      while (padrao[i % 4] === 0) i++
      const f = i % 4, dur = padrao[f]; setFase(f); setResta(dur)
      if (haptico && navigator.vibrate) navigator.vibrate(15)
      if (audio && f === 0) { ctx.current ??= new AudioContext(); sino(ctx.current) }
      if (!reduzMovimento && forma.current && (f === 0 || f === 2)) forma.current.animate([{ transform: `scale(${f === 0 ? 0.62 : 1})` }, { transform: `scale(${f === 0 ? 1 : 0.62})` }], { duration: dur * 1000, easing: 'ease-in-out', fill: 'forwards' })
      let r = dur; clearInterval(tick); tick = setInterval(() => setResta(--r > 0 ? r : 0), 1000)
      i++; t = setTimeout(passo, dur * 1000)
    }
    passo()
    return () => { cancel = true; clearTimeout(t); clearInterval(tick); forma.current?.getAnimations().forEach((a) => a.cancel()) }
  }, [ativo, padrao.join(','), reduzMovimento, audio, haptico]) // eslint-disable-line react-hooks/exhaustive-deps
  const cheia = ativo ? (fase === 0 || fase === 1) : false
  return (
    <div className="centro" style={{ display: 'grid', placeItems: 'center', gap: '1rem' }}>
      <div style={{ width: 'min(70vw, 280px)', aspectRatio: '1', display: 'grid', placeItems: 'center' }}>
        <div ref={forma} aria-hidden="true" style={{ width: '100%', height: '100%', borderRadius: '58% 42% 55% 45% / 46% 56% 44% 54%', background: 'radial-gradient(circle at 35% 30%, var(--leaf), var(--water) 60%, var(--mauve))', transform: reduzMovimento ? (cheia ? 'scale(1)' : 'scale(.7)') : 'scale(.62)', border: '3px solid var(--forest)' }} />
      </div>
      <p role="status" aria-live="polite" style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', margin: 0 }}>{ativo ? `${ROT[fase]} · ${resta}` : 'Pronto quando você quiser'}</p>
      <p className="suave" style={{ margin: 0 }}>Ritmo: inspira {padrao[0]}s{padrao[1] ? `, segura ${padrao[1]}s` : ''}, expira {padrao[2]}s{padrao[3] ? `, descansa ${padrao[3]}s` : ''}. Pare a qualquer momento.</p>
    </div>
  )
}
