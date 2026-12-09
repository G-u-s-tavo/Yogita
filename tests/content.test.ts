import fs from 'node:fs'
import { catalogo, tecnicas } from './helpers'

describe('ingestão de conteúdo', () => {
  const cat = catalogo()
  it('164 posturas distintas, slugs únicos', () => { expect(cat).toHaveLength(164); expect(new Set(cat.map((a) => a.slug)).size).toBe(164) })
  it('contagens por família somam 164 e batem com o Arquivo Mestre', () => {
    const esperado: Record<string, number> = { 'em-pe': 34, sentadas: 32, 'ajoelhadas-quadris': 23, 'apoios-solo': 11, extensoes: 21, torcoes: 10, inversoes: 10, 'equilibrios-bracos': 13, restaurativas: 10 }
    for (const [f, n] of Object.entries(esperado)) expect(cat.filter((a) => a.familia === f)).toHaveLength(n)
    expect(Object.values(esperado).reduce((a, b) => a + b)).toBe(164)
  })
  it('todas têm família, significado e nível válido', () => {
    for (const a of cat) { expect(a.familia).toBeTruthy(); expect(a.significado).toBeTruthy(); expect(['base', 'intermediaria', 'avancada', 'requer_instrucao']).toContain(a.nivel) }
  })
  it('inversões (exceto Viparita Karani) e equilíbrios sobre os braços exigem instrução', () => {
    for (const a of cat.filter((x) => x.familia === 'inversoes' && x.slug !== 'viparita-karani')) expect(a.nivel).toBe('requer_instrucao')
    for (const a of cat.filter((x) => x.familia === 'equilibrios-bracos')) expect(a.nivel).toBe('requer_instrucao')
  })
  it('Eka Pada Koundinyasana I segue sem ficha na pesquisa e fica pendente', () => { expect(cat.find((a) => a.slug === 'eka-pada-koundinyasana-i')?.status).toBe('ficha_pendente') })
  it('163 posturas têm ficha completa vinda da pesquisa, com IAST, descrição, ações e adaptações', () => {
    const completas = cat.filter((a) => a.status === 'ficha_completa'); expect(completas).toHaveLength(163)
    for (const a of completas) { expect(a.nome_iast).toBeTruthy(); expect(a.descricao.length).toBeGreaterThan(20); expect(a.acoes_regioes).toBeTruthy(); expect(a.adaptacoes.length).toBeGreaterThan(0); expect(a.fontes.some((f) => f.tipo === 'pesquisa')).toBe(true) }
  })
  it('textos começam em maiúscula e não têm ponto duplo', () => {
    for (const a of cat.filter((x) => x.descricao)) { expect(a.descricao[0]).toBe(a.descricao[0].toUpperCase()); expect(a.descricao).not.toMatch(/\.\.$/); for (const x of a.adaptacoes) expect(x).not.toMatch(/\.\.$/) }
  })
  it('versões apoiadas ficam dentro da postura-base (12 fichas extras)', () => {
    expect(cat.flatMap((a) => a.versoes ?? [])).toHaveLength(12)
    expect(cat.find((a) => a.slug === 'savasana')?.versoes?.[0]).toMatchObject({ tipo: 'apoiada', titulo: 'Savasana com apoio' })
    expect(cat.find((a) => a.slug === 'phalakasana')?.versoes?.[0]).toMatchObject({ tipo: 'apelido' })
  })
  it('notas de segurança por família chegam às famílias certas', () => {
    const fam = JSON.parse(fs.readFileSync('public/content/asanas.json', 'utf8')).familias
    for (const f of ['inversoes', 'equilibrios-bracos', 'extensoes', 'sentadas', 'restaurativas']) expect(fam.find((x: { id: string }) => x.id === f).notas.seguranca?.length, f).toBeGreaterThan(0)
    expect(fam.find((x: { id: string }) => x.id === 'inversoes').notas.seguranca.join(' ')).toMatch(/Sirsasana|Sarvangasana/)
  })
  it('posturas citadas nas notas de segurança da pesquisa não entram no nível base', () => {
    for (const s of ['hanumanasana', 'samakonasana', 'chaturanga-dandasana', 'vasisthasana', 'tolasana', 'purvottanasana', 'kurmasana', 'yogadandasana', 'akarnadhanurasana', 'supta-padmasana', 'supta-virasana', 'supta-vajrasana', 'sirsasana', 'sarvangasana']) { const a = cat.find((x) => x.slug === s); if (a) expect(a.nivel, s).not.toBe('base') }
  })
  it('técnicas vigorosas e retenção ficam ocultas por padrão', () => {
    const t = tecnicas(); for (const s of ['kapalabhati', 'bhastrika', 'kumbhaka']) expect(t.find((x) => x.slug === s)?.oculta_por_padrao).toBe(true)
  })
  it('todo arquivo de conhecimento existe e tem blocos', () => {
    const idx = JSON.parse(fs.readFileSync('public/content/conhecimento/index.json', 'utf8'))
    expect(idx.length).toBeGreaterThanOrEqual(13)
    for (const c of idx) expect(JSON.parse(fs.readFileSync(`public/content/conhecimento/${c.slug}.json`, 'utf8')).blocos.length).toBeGreaterThan(0)
  })
  it('nenhum texto de cobrança no conteúdo do app (streak, falha)', () => {
    const src = fs.readdirSync('src', { recursive: true }).filter((f) => /\.(tsx?|css)$/.test(String(f))).map((f) => fs.readFileSync(`src/${f}`, 'utf8')).join('\n')
    expect(src).not.toMatch(/streak|dias seguidos|você falhou|meta perdida|sequência de dias/i)
  })
})
