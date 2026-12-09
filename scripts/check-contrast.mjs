// Valida contraste WCAG AA (4.5:1 texto, 3:1 texto grande/UI) para os pares dos tokens. Falha o CI se reprovar.
import fs from 'node:fs'
const css = fs.readFileSync('src/styles/tokens.css', 'utf8')
const decls = (re) => Object.fromEntries([...(css.match(re)?.[0] ?? '').matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
const claro = decls(/:root \{[\s\S]*?\n\}/)
const esc = { ...claro, ...decls(/:root\[data-tema='escuro'\] \{[\s\S]*?\n\}/) }
const resolve = (vars, nome) => { let v = vars[nome]; for (let i = 0; i < 5 && v && v.startsWith('var('); i++) v = vars[v.slice(6, -1)]; return /^#[0-9a-fA-F]{6}$/.test(v ?? '') ? v : undefined }
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }
const razao = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
// [texto, fundo, mínimo]
const pares = [
  ['text', 'bg', 4.5], ['text', 'surface', 4.5], ['text-soft', 'bg', 4.5], ['text-soft', 'surface', 4.5], ['heading', 'bg', 4.5], ['heading', 'surface', 4.5],
  ['link', 'bg', 4.5], ['link', 'surface', 4.5], ['danger-text', 'bg', 4.5], ['danger-text', 'surface', 4.5], ['on-accent', 'accent', 4.5], ['on-chip', 'chip-leaf', 4.5], ['on-chip', 'chip-mauve', 4.5],
  ['on-chip', 'chip-water', 4.5], ['on-chip', 'chip-clay', 4.5], ['focus', 'bg', 3], ['accent', 'bg', 3], ['line', 'bg', 1.2],
]
let falhas = 0
for (const [nome, vars] of [['claro', claro], ['escuro', esc]]) {
  for (const [t, f, min] of pares) {
    const a = resolve(vars, t), b = resolve(vars, f)
    // tokens definidos como var(--x) herdam o valor do tom base
    const A = a, B = b
    if (!A || !B) { console.log(`? ${nome} ${t}/${f}: token sem hex`); falhas++; continue }
    const r = razao(A, B); const ok = r >= min
    if (!ok) falhas++
    console.log(`${ok ? 'ok ' : 'FALHA'} ${nome.padEnd(6)} ${t}/${f} ${r.toFixed(2)} (mín ${min})`)
  }
}
process.exit(falhas ? 1 : 0)
