import type { Table } from 'dexie'
import { db, agora } from './db'
import { mesclar } from './merge'
import { supabase } from './supabase'
import { log } from './logger'
import { TABELAS, type Base, type Tabela } from './types'

export type EstadoSync = 'local' | 'sincronizando' | 'sincronizado' | 'erro'
let estado: EstadoSync = 'local'
const ouvintes = new Set<(e: EstadoSync) => void>()
const set = (e: EstadoSync) => { estado = e; ouvintes.forEach((f) => f(e)) }
export const estadoSync = () => estado
export const aoMudarSync = (f: (e: EstadoSync) => void) => { ouvintes.add(f); return () => void ouvintes.delete(f) }

const COLS_LOCAIS = ['concluida_em'] // colunas aceitas; o restante vai como está
const paraRemoto = (r: Base) => { return { ...(r as unknown as Record<string, unknown>) } }
let rodando = false

/** Envia a fila (com retentativa exponencial) e puxa o que mudou no servidor. */
export async function sincronizar(userId: string): Promise<void> {
  if (!supabase || rodando || !navigator.onLine) return
  rodando = true; set('sincronizando')
  try {
    const fila = await db.fila.toArray()
    const vistos = new Set<string>()
    for (const item of fila.reverse()) { // último estado de cada registro basta
      const k = item.tabela + item.id
      if (vistos.has(k)) { await db.fila.delete(item.seq!); continue }
      vistos.add(k)
      if (item.tentativas > 0 && Date.now() - new Date(item.ts).getTime() < Math.min(2 ** item.tentativas * 1000, 300000)) continue
      const reg = await (db as unknown as Record<string, Table<Base, string>>)[item.tabela].get(item.id)
      if (!reg) { await db.fila.delete(item.seq!); continue }
      let payload = { ...paraRemoto(reg), user_id: userId } as Record<string, unknown>
      if (item.tabela === 'profiles' && payload.id !== userId) { // perfil local anterior ao login: adota o id da conta
        payload = { ...payload, id: userId }; await db.profiles.put({ ...(reg as unknown as Record<string, unknown>), id: userId } as never); await db.profiles.delete(reg.id)
      }
      const { error } = await supabase.from(item.tabela).upsert(payload, { onConflict: 'id', ignoreDuplicates: item.tabela === 'checkins' })
      if (error) { await db.fila.update(item.seq!, { tentativas: item.tentativas + 1, ts: agora() }); await db.sync_log.add({ ts: agora(), tipo: 'erro', detalhe: `${item.tabela}: ${error.code ?? 'erro'}` }); log.warn(`sync ${item.tabela}: ${error.code}`) }
      else await db.fila.delete(item.seq!)
    }
    const desde = ((await db.meta.get('ultimo_pull'))?.valor as string) ?? '1970-01-01T00:00:00Z'
    for (const t of TABELAS) {
      const { data, error } = await supabase.from(t).select('*').gt('updated_at', desde).limit(1000)
      if (error || !data) continue
      const tab = (db as unknown as Record<string, Table<Base, string>>)[t]
      const m = mesclar(t as Tabela, (await tab.toArray()) as never, data as never)
      await tab.bulkPut(m.final as Base[])
      for (const c of m.conflitos) await db.sync_log.add({ ts: agora(), tipo: 'conflito', detalhe: c })
    }
    await db.meta.put({ chave: 'ultimo_pull', valor: agora() })
    set((await db.fila.count()) ? 'local' : 'sincronizado')
  } catch (e) { log.error('sync falhou: ' + (e as Error).message); set('erro') } finally { rodando = false }
}
void COLS_LOCAIS
