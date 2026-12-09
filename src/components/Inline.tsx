import type { ReactNode } from 'react'
/** Renderiza **negrito** e *itálico* sem usar HTML cru (seguro contra injeção). */
export function Inline({ x }: { x: string }) {
  const partes: ReactNode[] = []; const re = /\*\*(.+?)\*\*|\*(.+?)\*/g; let i = 0, m: RegExpExecArray | null, k = 0
  while ((m = re.exec(x))) { if (m.index > i) partes.push(x.slice(i, m.index)); partes.push(m[1] ? <strong key={k++}>{m[1]}</strong> : <em key={k++}>{m[2]}</em>); i = m.index + m[0].length }
  if (i < x.length) partes.push(x.slice(i))
  return <>{partes}</>
}
