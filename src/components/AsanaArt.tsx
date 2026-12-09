import type { Asana } from '../lib/types'

const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }
const FUNDO: Record<string, string> = { 'em-pe': 'var(--chip-leaf)', sentadas: 'var(--chip-water)', 'ajoelhadas-quadris': 'var(--chip-clay)', 'apoios-solo': 'var(--chip-mauve)', extensoes: 'var(--chip-leaf)', torcoes: 'var(--chip-clay)', inversoes: 'var(--chip-water)', 'equilibrios-bracos': 'var(--chip-mauve)', restaurativas: 'var(--chip-water)' }

/** Silhueta esquemática por família (não é guia de execução). j = pequena variação determinística por postura. */
function figura(f: string, j: number, slug = '') {
  const a = (j % 7) - 3, b = ((j >> 3) % 7) - 3
  switch (f) {
    case 'em-pe': if (/^(tadasana|samasthiti)$/.test(slug)) return <g><circle fill="var(--forest)" strokeWidth="0" cx="100" cy="38" r="12" /><path d="M100 52 V114 M100 68 L84 108 M100 68 L116 108 M100 114 L88 172 M100 114 L112 172" /></g>
      return <g><circle fill="var(--forest)" strokeWidth="0" cx="100" cy="38" r="12" /><path d={`M100 52 V114 M100 70 L${78 + a} 42 M100 70 L${122 + b} 42 M100 114 L${84 + a} 172 M100 114 L${116 + b} 172`} /></g>
    case 'sentadas': return <g><circle fill="var(--forest)" strokeWidth="0" cx="100" cy="66" r="12" /><path d={`M100 80 V132 M100 96 L${70 + a} 138 M100 96 L${130 + b} 138 M62 150 Q100 ${164 + a} 138 150 M62 150 Q${100} 136 138 150`} /></g>
    case 'ajoelhadas-quadris': return <g><circle fill="var(--forest)" strokeWidth="0" cx="58" cy="124" r="12" /><path d={`M70 128 Q110 ${108 + a} 150 146 M150 146 L${110 + b} 164 M62 138 L${30 + a} 160`} /></g>
    case 'apoios-solo': return <g><circle fill="var(--forest)" strokeWidth="0" cx="66" cy="112" r="11" /><path d={`M52 166 L${100 + a} 74 L150 166 M${76 + b} 120 L${100 + a} 74`} /></g>
    case 'extensoes': return <g><circle fill="var(--forest)" strokeWidth="0" cx="136" cy="76" r="12" /><path d={`M30 162 H116 M116 162 Q${140 + a} 140 132 92`} /><path d={`M116 160 L${96 + b} 128`} /></g>
    case 'torcoes': return <g><circle fill="var(--forest)" strokeWidth="0" cx={108 + a} cy="68" r="12" /><path d={`M100 82 V132 M100 98 L${134 + b} 112 M100 98 L${70 + a} 118 M62 152 Q100 ${166} 138 152`} /></g>
    case 'inversoes': return <g><circle fill="var(--forest)" strokeWidth="0" cx="42" cy="146" r="11" /><path d={`M54 158 H128 M128 158 V ${56 + a}`} /><path d="M128 160 L150 160" /></g>
    case 'equilibrios-bracos': return <g><circle fill="var(--forest)" strokeWidth="0" cx={136 + a} cy="84" r="11" /><path d={`M64 168 L72 130 M136 168 L126 130 M72 130 Q100 ${86 + b} 126 112 M90 112 L${76 + a} 96`} /></g>
    default: return <g><circle fill="var(--forest)" strokeWidth="0" cx="36" cy="112" r="11" /><path d={`M50 124 H170`} /><path d="M44 142 H150" strokeWidth="5" opacity=".6" /></g>
  }
}
function folha(j: number) {
  const r = (j % 40) - 20
  return <path d="M0 0 C 14 -26 46 -34 70 -30 C 66 -4 40 24 0 0 Z M0 0 L 58 -22" transform={`rotate(${r})`} />
}

export function AsanaArt({ a, grande = false }: { a: Pick<Asana, 'slug' | 'nome' | 'familia' | 'ordem'>; grande?: boolean }) {
  const h = hash(a.slug)
  const num = String(a.ordem).padStart(2, '0')
  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={`Ilustração estilizada para ${a.nome}. É uma figura esquemática da família, não um guia de execução.`} style={{ width: '100%', display: 'block', aspectRatio: '1', background: FUNDO[a.familia] ?? 'var(--chip-leaf)' }}>
      <g fill="none" stroke="var(--forest)" strokeWidth="1.2" opacity=".55" transform={`translate(${20 + (h % 40)} ${60 + ((h >> 4) % 60)}) scale(1.1)`}>{folha(h)}</g>
      <g fill="none" stroke="var(--forest)" strokeWidth="1.2" opacity=".4" transform={`translate(${150 - (h % 30)} ${190 - ((h >> 6) % 30)}) scale(.8) rotate(160)`}>{folha(h >> 5)}</g>
      <g fill="var(--forest)" stroke="var(--forest)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" style={{ fill: 'none' }}>
        {figura(a.familia, h, a.slug)}
      </g>
      <text x="10" y="22" fontFamily="var(--font-mono)" fontSize="9" fill="var(--ink)">nº {num}</text>
      <text x="10" y="192" fontFamily="var(--font-display)" fontStyle="italic" fontWeight="600" fontSize={grande ? 15 : 14} fill="var(--ink)" textLength={Math.min(180, a.nome.length * 8.4)} lengthAdjust="spacingAndGlyphs">{a.nome}</text>
    </svg>
  )
}
