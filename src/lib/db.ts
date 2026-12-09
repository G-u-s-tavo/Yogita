import Dexie, { type Table } from 'dexie'
import type { Checkin, Favorite, Goal, Journal, Profile, Project, Routine, Session, WeeklyItem, Base } from './types'

export interface FilaItem { seq?: number; tabela: string; id: string; op: 'upsert' | 'delete'; ts: string; tentativas: number }
export interface LogSync { id?: number; ts: string; tipo: string; detalhe: string }
export interface Meta { chave: string; valor: unknown }

export class YogitaDB extends Dexie {
  profiles!: Table<Profile, string>
  goals!: Table<Goal, string>
  sessions!: Table<Session, string>
  routines!: Table<Routine, string>
  weekly_plan!: Table<WeeklyItem, string>
  projects!: Table<Project, string>
  checkins!: Table<Checkin, string>
  journal_entries!: Table<Journal, string>
  favorites!: Table<Favorite, string>
  fila!: Table<FilaItem, number>
  sync_log!: Table<LogSync, number>
  meta!: Table<Meta, string>
  constructor(nome = 'yogita') {
    super(nome)
    const base = 'id, updated_at, deleted_at'
    this.version(1).stores({
      profiles: base, goals: base, sessions: base + ', concluida_em, data_planejada', routines: base, weekly_plan: base + ', dia',
      projects: base, checkins: base + ', quando', journal_entries: base, favorites: base + ', [item_type+item_slug]',
      fila: '++seq, tabela, id', sync_log: '++id, ts', meta: 'chave',
    })
  }
}
export let db = new YogitaDB()
export const reabrirDb = (nome: string) => { db = new YogitaDB(nome); return db }

export const agora = () => new Date().toISOString()
export const novoId = () => crypto.randomUUID()
export const clientId = (): string => {
  let c = localStorage.getItem('yogita.client_id')
  if (!c) { c = novoId(); localStorage.setItem('yogita.client_id', c) }
  return c
}

/** Toda escrita grava primeiro no IndexedDB e enfileira o envio. */
export async function salvar<T extends Base>(tabela: string, parcial: Partial<T> & { id?: string }, userId?: string | null): Promise<T> {
  const t = (db as unknown as Record<string, Table<T, string>>)[tabela]
  const existente = parcial.id ? await t.get(parcial.id) : undefined
  const reg = {
    ...(existente ?? {}), ...parcial,
    id: parcial.id ?? novoId(), user_id: userId ?? existente?.user_id ?? null, client_id: clientId(),
    created_at: existente?.created_at ?? agora(), updated_at: agora(), deleted_at: parcial.deleted_at ?? null,
  } as T
  await t.put(reg)
  await db.fila.add({ tabela, id: reg.id, op: 'upsert', ts: agora(), tentativas: 0 })
  return reg
}
/** Exclusão lógica. */
export async function apagar(tabela: string, id: string) {
  const t = (db as unknown as Record<string, Table<Base, string>>)[tabela]
  const r = await t.get(id); if (!r) return
  await t.put({ ...r, deleted_at: agora(), updated_at: agora() })
  await db.fila.add({ tabela, id, op: 'delete', ts: agora(), tentativas: 0 })
}
export const ativos = <T extends Base>(xs: T[]) => xs.filter((x) => !x.deleted_at)
