// Logger com níveis. Desligado em produção por padrão; sem dados pessoais.
type Nivel = 'debug' | 'info' | 'warn' | 'error'
const ordem: Record<Nivel, number> = { debug: 0, info: 1, warn: 2, error: 3 }
export interface Entrada { t: string; nivel: Nivel; msg: string }
const buffer: Entrada[] = []
let minimo: Nivel = (import.meta as { env?: { DEV?: boolean } }).env?.DEV ? 'debug' : 'error'
export const setNivel = (n: Nivel) => { minimo = n }
const limpa = (s: string) => s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[token]')
function registra(nivel: Nivel, msg: string) {
  const e = { t: new Date().toISOString(), nivel, msg: limpa(msg) }
  buffer.push(e); if (buffer.length > 200) buffer.shift()
  if (ordem[nivel] >= ordem[minimo]) (nivel === 'error' ? console.error : nivel === 'warn' ? console.warn : console.log)(`[yogita] ${e.msg}`)
}
export const log = { debug: (m: string) => registra('debug', m), info: (m: string) => registra('info', m), warn: (m: string) => registra('warn', m), error: (m: string) => registra('error', m) }
export const entradas = () => buffer.slice()
