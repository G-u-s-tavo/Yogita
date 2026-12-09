import { APPEND_ONLY, type Base, type Tabela } from './types'

export interface ResultadoMerge<T> { final: T[]; adicionados: number; atualizados: number; mantidos: number; conflitos: string[] }

/**
 * Reconciliação por registro: último a escrever vence (updated_at).
 * Tabelas append-only (check-ins) e sessões concluídas nunca são sobrescritas nem apagadas: a versão já existente permanece.
 */
export function mesclar<T extends Base & { concluida_em?: string | null }>(tabela: Tabela, locais: T[], remotos: T[]): ResultadoMerge<T> {
  const mapa = new Map(locais.map((r) => [r.id, r]))
  let adicionados = 0, atualizados = 0, mantidos = 0
  const conflitos: string[] = []
  for (const r of remotos) {
    const l = mapa.get(r.id)
    if (!l) { mapa.set(r.id, r); adicionados++; continue }
    const imutavel = APPEND_ONLY.includes(tabela) || (tabela === 'sessions' && !!l.concluida_em)
    if (imutavel) {
      if (JSON.stringify({ ...l, updated_at: 0, deleted_at: 0 }) !== JSON.stringify({ ...r, updated_at: 0, deleted_at: 0 })) conflitos.push(`${tabela}:${r.id} imutável, mantida a versão existente`)
      mantidos++; continue
    }
    if (r.updated_at > l.updated_at) { mapa.set(r.id, r); atualizados++ } else mantidos++
    if (r.updated_at === l.updated_at && JSON.stringify(r) !== JSON.stringify(l)) conflitos.push(`${tabela}:${r.id} empate de updated_at`)
  }
  return { final: [...mapa.values()], adicionados, atualizados, mantidos, conflitos }
}
