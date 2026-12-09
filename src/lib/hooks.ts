import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'

export function useLive<T>(consulta: () => Promise<T>, inicial: T, deps: unknown[] = []): T {
  const [v, setV] = useState<T>(inicial)
  useEffect(() => { const s = liveQuery(consulta).subscribe({ next: setV, error: () => undefined }); return () => s.unsubscribe() }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}
export function useReduzMovimento(forcado: boolean) {
  const [sis, setSis] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => { const m = window.matchMedia('(prefers-reduced-motion: reduce)'); const f = () => setSis(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return sis || forcado
}
