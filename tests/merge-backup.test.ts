import { mesclar } from '../src/lib/merge'
import { db, salvar } from '../src/lib/db'
import { exportar, validar, previa, importar, canonico, sha256, BackupInvalido, SCHEMA_ATUAL } from '../src/lib/backup'
import type { Checkin, Session } from '../src/lib/types'

const reg = (id: string, up: string, extra: object = {}) => ({ id, created_at: '2026-01-01T00:00:00Z', updated_at: up, deleted_at: null, ...extra })

describe('reconciliação', () => {
  it('último a escrever vence por registro', () => {
    const r = mesclar('goals', [reg('a', '2026-01-02T00:00:00Z', { titulo: 'velho' })] as never, [reg('a', '2026-01-03T00:00:00Z', { titulo: 'novo' }), reg('b', '2026-01-01T00:00:00Z')] as never)
    expect(r.final.find((x) => x.id === 'a')).toMatchObject({ titulo: 'novo' }); expect(r.adicionados).toBe(1); expect(r.atualizados).toBe(1)
  })
  it('não duplica ao mesclar o mesmo registro duas vezes', () => {
    const a = [reg('a', '2026-01-02T00:00:00Z')] as never
    expect(mesclar('goals', a, a).final).toHaveLength(1)
  })
  it('check-ins são append-only: remoto nunca sobrescreve nem apaga', () => {
    const l = [reg('c', '2026-01-01T00:00:00Z', { energia: 3 })], rm = [reg('c', '2026-02-01T00:00:00Z', { energia: 1, deleted_at: '2026-02-01T00:00:00Z' })]
    const r = mesclar('checkins', l as never, rm as never)
    expect(r.final[0]).toMatchObject({ energia: 3, deleted_at: null }); expect(r.conflitos.length).toBe(1)
  })
  it('sessão concluída é imutável; planejada é editável', () => {
    const l = [reg('s', '2026-01-01T00:00:00Z', { titulo: 'x', concluida_em: '2026-01-01T10:00:00Z' })]
    expect(mesclar('sessions', l as never, [reg('s', '2026-03-01T00:00:00Z', { titulo: 'y', concluida_em: '2026-01-01T10:00:00Z' })] as never).final[0]).toMatchObject({ titulo: 'x' })
    const p = [reg('p', '2026-01-01T00:00:00Z', { titulo: 'x', concluida_em: null })]
    expect(mesclar('sessions', p as never, [reg('p', '2026-03-01T00:00:00Z', { titulo: 'y', concluida_em: null })] as never).final[0]).toMatchObject({ titulo: 'y' })
  })
})

describe('backup', () => {
  beforeEach(async () => { for (const t of ['sessions', 'checkins', 'journal_entries', 'goals', 'favorites', 'fila']) await (db as never as Record<string, { clear(): Promise<void> }>)[t].clear() })
  const popular = async () => {
    await salvar<Session>('sessions', { titulo: 'Manhã', tipo: 'livre', data_planejada: null, concluida_em: '2026-12-01T08:00:00Z', duracao_min: 10, intensidade: 2, nota: 'bom', blocks: [] } as never, 'u1')
    await salvar<Checkin>('checkins', { quando: '2026-12-01T08:00:00Z', energia: 3, conforto: 4, humor: 'calmo', areas_atencao: [], nota: '' } as never, 'u1')
  }
  it('exportar → apagar tudo → importar restaura o progresso', async () => {
    await popular(); const b = await exportar('u1')
    expect(b.app).toBe('yogita'); expect(b.schema_version).toBe(SCHEMA_ATUAL); expect(b.counts.sessions).toBe(1)
    await db.sessions.clear(); await db.checkins.clear()
    const v = await validar(JSON.stringify(b)); const p = await previa(v, 'u1')
    expect(p.contagens.sessions.novos).toBe(1); expect(p.texto).toMatch(/1 sessões, 1 check-ins/)
    await importar(v, 'mesclar', 'u1')
    expect(await db.sessions.count()).toBe(1); expect(await db.checkins.count()).toBe(1)
    await importar(v, 'mesclar', 'u1'); expect(await db.sessions.count()).toBe(1) // sem duplicar
  })
  it('substituir troca tudo; mesclar mantém o que já existe', async () => {
    await popular(); const b = await exportar('u1')
    await salvar('goals', { titulo: 'extra', descricao: '', tipo: 'livre', status: 'ativo', inicio: null, fim: null } as never, 'u1')
    await importar(await validar(JSON.stringify(b)), 'mesclar', 'u1'); expect(await db.goals.count()).toBe(1)
    await importar(await validar(JSON.stringify(b)), 'substituir', 'u1'); expect(await db.goals.count()).toBe(0)
  })
  it('arquivo corrompido não quebra e nada é importado', async () => {
    await popular(); const b = await exportar('u1')
    await expect(validar('{ não é json')).rejects.toThrow(BackupInvalido)
    const adulterado = JSON.parse(JSON.stringify(b)); adulterado.data.sessions[0].titulo = 'adulterado'
    await expect(validar(JSON.stringify(adulterado))).rejects.toThrow(/checksum/)
    await expect(validar(JSON.stringify({ app: 'outro' }))).rejects.toThrow(/não parece/)
    await expect(validar(JSON.stringify({ ...b, schema_version: 99 }))).rejects.toThrow(/mais nova/)
  })
  it('migra backup antigo (v1: tabela journal, sem deleted_at)', async () => {
    const data = { sessions: [{ id: 's1', created_at: 'x', updated_at: '2026-01-01T00:00:00Z' }], journal: [{ id: 'j1', created_at: 'x', updated_at: '2026-01-01T00:00:00Z', titulo: 'a', texto: 'b' }] }
    const v1 = { app: 'yogita', schema_version: 1, exported_at: '', user_id_hash: 'local', counts: {}, data, checksum: await sha256(canonico(data)) }
    const v = await validar(JSON.stringify(v1))
    expect(v.schema_version).toBe(SCHEMA_ATUAL); expect(v.data.journal_entries).toHaveLength(1); expect(v.data.journal).toBeUndefined(); expect(v.data.sessions[0].deleted_at).toBeNull()
    await importar(v, 'mesclar', null); expect(await db.journal_entries.count()).toBe(1)
  })
  it('detecta arquivo de outra conta e reatribui os registros à conta atual', async () => {
    await popular(); const b = await exportar('u1'); await db.sessions.clear()
    const v = await validar(JSON.stringify(b)); const p = await previa(v, 'u2'); expect(p.deOutraConta).toBe(true)
    await importar(v, 'mesclar', 'u2'); expect((await db.sessions.toArray())[0].user_id).toBe('u2')
  })
})
