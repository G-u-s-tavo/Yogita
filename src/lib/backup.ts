import { db, ativos } from './db'
import { mesclar } from './merge'
import { TABELAS, type Base, type Tabela } from './types'
import type { Table } from 'dexie'

export const SCHEMA_ATUAL = 2
export interface Backup {
  app: 'yogita'; schema_version: number; exported_at: string; user_id_hash: string
  counts: Record<string, number>; data: Record<string, Base[]>; checksum: string
}
export class BackupInvalido extends Error {}

const enc = new TextEncoder()
export async function sha256(txt: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', enc.encode(txt))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
}
/** JSON canônico: chaves ordenadas, para o checksum não depender da ordem. */
export function canonico(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']'
  if (v && typeof v === 'object') return '{' + Object.keys(v as object).sort().map((k) => JSON.stringify(k) + ':' + canonico((v as Record<string, unknown>)[k])).join(',') + '}'
  return JSON.stringify(v)
}

export async function exportar(userId: string | null, tabelas: readonly Tabela[] = TABELAS): Promise<Backup> {
  const data: Record<string, Base[]> = {}
  for (const t of tabelas) data[t] = await (db as unknown as Record<string, Table<Base, string>>)[t].toArray()
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, ativos(v).length]))
  return {
    app: 'yogita', schema_version: SCHEMA_ATUAL, exported_at: new Date().toISOString(),
    user_id_hash: userId ? (await sha256(userId)).slice(0, 16) : 'local', counts, data, checksum: await sha256(canonico(data)),
  }
}
export const nomeArquivo = (d = new Date()) => `yogita-backup-${d.toISOString().slice(0, 10)}.json`

// ---- migrações de versões antigas ----
const migracoes: Record<number, (d: Record<string, Base[]>) => Record<string, Base[]>> = {
  // v1 chamava a tabela de registros reflexivos de "journal" e não tinha exclusão lógica
  1: (d) => {
    const out: Record<string, Base[]> = { ...d }
    if (d.journal) { out.journal_entries = d.journal; delete out.journal }
    for (const k of Object.keys(out)) out[k] = (out[k] ?? []).map((r) => ({ ...r, deleted_at: r.deleted_at ?? null }))
    return out
  },
}

export async function validar(texto: string): Promise<Backup> {
  let j: Backup
  try { j = JSON.parse(texto) } catch { throw new BackupInvalido('Este arquivo não é um JSON válido. Ele pode estar corrompido.') }
  if (!j || j.app !== 'yogita') throw new BackupInvalido('Este arquivo não parece ser um backup do Yogita.')
  if (typeof j.schema_version !== 'number' || j.schema_version < 1) throw new BackupInvalido('A versão do backup não foi reconhecida.')
  if (j.schema_version > SCHEMA_ATUAL) throw new BackupInvalido('Este backup foi feito por uma versão mais nova do Yogita. Atualize o app para importá-lo.')
  if (!j.data || typeof j.data !== 'object') throw new BackupInvalido('O backup não contém dados.')
  if ((await sha256(canonico(j.data))) !== j.checksum) throw new BackupInvalido('O arquivo foi alterado ou está corrompido (checksum não confere). Nada foi importado.')
  let data = j.data; let v = j.schema_version
  while (v < SCHEMA_ATUAL) { data = migracoes[v] ? migracoes[v](data) : data; v++ }
  for (const [t, regs] of Object.entries(data)) {
    if (!Array.isArray(regs)) throw new BackupInvalido(`Tabela inválida: ${t}`)
    for (const r of regs) if (!r || typeof r.id !== 'string' || typeof r.updated_at !== 'string') throw new BackupInvalido(`Registro inválido em ${t}`)
  }
  return { ...j, data, schema_version: SCHEMA_ATUAL }
}

export interface Previa { contagens: Record<string, { total: number; novos: number }>; deOutraConta: boolean; versaoOriginal: number; texto: string }
export async function previa(b: Backup, userId: string | null, versaoOriginal = b.schema_version): Promise<Previa> {
  const contagens: Previa['contagens'] = {}
  for (const t of TABELAS) {
    const regs = (b.data[t] ?? []).filter((r) => !r.deleted_at)
    const existentes = new Set((await (db as unknown as Record<string, Table<Base, string>>)[t].toArray()).map((r) => r.id))
    contagens[t] = { total: regs.length, novos: regs.filter((r) => !existentes.has(r.id)).length }
  }
  const meu = userId ? (await sha256(userId)).slice(0, 16) : 'local'
  const deOutraConta = b.user_id_hash !== 'local' && meu !== 'local' && b.user_id_hash !== meu
  const nomes: Record<string, string> = { sessions: 'sessões', checkins: 'check-ins', journal_entries: 'registros', goals: 'objetivos', routines: 'rotinas', projects: 'projetos', favorites: 'favoritos', weekly_plan: 'itens do plano', profiles: 'perfil' }
  const partes = TABELAS.filter((t) => contagens[t].total).map((t) => `${contagens[t].total} ${nomes[t]}`)
  const novos = Object.values(contagens).reduce((s, c) => s + c.novos, 0)
  return { contagens, deOutraConta, versaoOriginal, texto: `Este arquivo tem ${partes.join(', ') || 'nenhum registro'}; ${novos} ${novos === 1 ? 'item ainda não está' : 'itens ainda não estão'} neste aparelho.` }
}

/** mesclar: adiciona o que falta, mantém o mais recente. substituir: troca tudo (exige confirmação na UI). Nunca apaga em silêncio. */
export async function importar(b: Backup, modo: 'mesclar' | 'substituir', userId: string | null) {
  const relatorio: Record<string, number> = {}
  for (const t of TABELAS) {
    const tab = (db as unknown as Record<string, Table<Base, string>>)[t]
    const recebidos = (b.data[t] ?? []).map((r) => ({ ...r, user_id: userId ?? r.user_id ?? null }))
    if (modo === 'substituir') { await tab.clear(); await tab.bulkPut(recebidos); relatorio[t] = recebidos.length }
    else {
      const m = mesclar(t, (await tab.toArray()) as never, recebidos as never)
      await tab.bulkPut(m.final as Base[]); relatorio[t] = m.adicionados + m.atualizados
    }
    for (const r of recebidos) await db.fila.add({ tabela: t, id: r.id, op: 'upsert', ts: new Date().toISOString(), tentativas: 0 })
  }
  return relatorio
}

/** Jornada em CSV legível (exportação parcial). */
export async function jornadaCsv(): Promise<string> {
  const esc = (s: unknown) => `"${String(s ?? '').replace(/"/g, '""')}"`
  const linhas = [['data', 'tipo', 'título', 'energia', 'conforto', 'humor', 'duração (min)', 'nota'].map(esc).join(',')]
  for (const c of ativos(await db.checkins.toArray())) linhas.push(['"' + c.quando.slice(0, 10) + '"', esc('check-in'), esc(''), c.energia, c.conforto, esc(c.humor), '', esc(c.nota)].join(','))
  for (const s of ativos(await db.sessions.toArray()).filter((x) => x.concluida_em)) linhas.push(['"' + (s.concluida_em ?? '').slice(0, 10) + '"', esc('sessão'), esc(s.titulo), '', '', '', s.duracao_min, esc(s.nota)].join(','))
  return linhas.join('\n')
}
