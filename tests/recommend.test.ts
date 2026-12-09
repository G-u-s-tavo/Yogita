import { recomendar, postura_segura, tecnica_segura, type Entrada } from '../src/lib/recommend'
import { catalogo, tecnicas } from './helpers'

const cat = catalogo(), tec = tecnicas()
const base = (o: Partial<Entrada> = {}): Entrada => ({
  intencao: 'soltar', energia: 3, conforto: 3, prefs: { intensidade: 2, duracao: 12, areas_atencao: [], experiencia: 'nova' },
  historico: [], favoritos: [], catalogo: cat, tecnicas: tec, hoje: new Date('2026-12-06T10:00:00Z'), ...o,
})
const porSlug = new Map(cat.map((a) => [a.slug, a]))
const posturas = (s: ReturnType<typeof recomendar>) => s.session.blocks.filter((b) => b.tipo === 'asana').map((b) => porSlug.get(b.slug)!)

describe('recomendador', () => {
  it('R1: energia baixa prioriza restaurativas, reduz duração e intensidade', () => {
    const r = recomendar(base({ energia: 1, intencao: 'acordar', prefs: { intensidade: 4, duracao: 20, areas_atencao: [], experiencia: 'regular' } }))
    expect(posturas(r).filter((a) => a.restaurativa).length).toBeGreaterThanOrEqual(Math.ceil(posturas(r).length / 2))
    expect(r.session.duracao_min).toBeLessThanOrEqual(16)
    expect(r.session.intensidade).toBeLessThanOrEqual(2)
    expect(r.reason).toMatch(/pouca energia/)
  })
  it('R2: a intenção muda o resultado', () => {
    const a = recomendar(base({ intencao: 'acordar' })), b = recomendar(base({ intencao: 'dormir' }))
    expect(a.session.blocks.map((x) => x.slug)).not.toEqual(b.session.blocks.map((x) => x.slug))
    expect(posturas(b).every((p) => p.familia === 'restaurativas' || p.restaurativa || p.familia === 'ajoelhadas-quadris')).toBe(true)
  })
  it('R3: nunca sugere postura avançada, inversão, equilíbrio sobre os braços, retenção ou respiração vigorosa — em todas as combinações', () => {
    const intencoes = ['acordar', 'soltar', 'foco', 'acalmar', 'dormir', null] as const
    for (const i of intencoes) for (const energia of [1, 3, 5]) for (const variante of [0, 1, 2, 3]) for (const exp of ['nova', 'regular'] as const) {
      const r = recomendar(base({ intencao: i, energia, variante, prefs: { intensidade: 5, duracao: 30, areas_atencao: [], experiencia: exp } }))
      for (const p of posturas(r)) {
        expect(['avancada', 'requer_instrucao']).not.toContain(p.nivel)
        expect(p.equilibrio_bracos).toBe(false)
        expect(p.inversao && p.slug !== 'viparita-karani').toBe(false)
      }
      for (const b of r.session.blocks.filter((x) => x.tipo === 'respiracao')) expect(b.slug).not.toMatch(/kapalabhati|bhastrika|kumbhaka/)
    }
  })
  it('R3: o filtro de postura exclui toda a lista avançada e permite Viparita Karani', () => {
    for (const a of cat) if (a.nivel === 'avancada' || a.nivel === 'requer_instrucao') expect(postura_segura(a)).toBe(false)
    expect(postura_segura(porSlug.get('viparita-karani')!)).toBe(true)
    expect(postura_segura(porSlug.get('sirsasana')!)).toBe(false)
    expect(tec.filter((t) => t.oculta_por_padrao).every((t) => !tecnica_segura(t))).toBe(true)
  })
  it('R4: respeita áreas de atenção', () => {
    const r = recomendar(base({ intencao: 'acordar', prefs: { intensidade: 2, duracao: 20, areas_atencao: ['joelhos', 'lombar'], experiencia: 'nova' } }))
    for (const p of posturas(r)) expect(['ajoelhadas-quadris', 'sentadas', 'extensoes', 'torcoes']).not.toContain(p.familia)
    expect(r.reason).toMatch(/Deixei de fora/)
  })
  it('R5: varia em relação a ontem e favorece favoritos', () => {
    const r1 = recomendar(base())
    const ontem = [{ concluida_em: '2026-12-05T20:00:00Z', blocks: r1.session.blocks }]
    const r2 = recomendar(base({ historico: ontem }))
    const igual = r2.session.blocks.filter((b) => r1.session.blocks.some((c) => c.slug === b.slug && b.tipo === 'asana')).length
    expect(igual).toBeLessThan(posturas(r1).length)
    const fav = posturas(r1)[0].slug
    const r3 = recomendar(base({ favoritos: [fav], variante: 3 }))
    expect(r3.session.blocks.map((b) => b.slug)).toContain(fav)
  })
  it('R6: trocar (variante) devolve outra sugestão', () => {
    const a = recomendar(base({ variante: 0 })), b = recomendar(base({ variante: 1 }))
    expect(JSON.stringify(a.session.blocks)).not.toEqual(JSON.stringify(b.session.blocks))
  })
  it('R7: sem dados monta na hora uma prática de 5 a 15 min com base e restaurativas', () => {
    const r = recomendar(base({ intencao: null, energia: null, conforto: null, prefs: { intensidade: 2, duracao: 40, areas_atencao: [], experiencia: 'nova' } }))
    expect(r.session.duracao_min).toBeGreaterThanOrEqual(5); expect(r.session.duracao_min).toBeLessThanOrEqual(16)
    expect(posturas(r).every((p) => p.nivel === 'base')).toBe(true)
    expect(r.regras).toContain('R7')
    expect(r.reason).toMatch(/curta/)
    expect(r.session.blocks.at(-1)?.tipo).toBe('repouso')
  })
  it('a explicação nunca usa linguagem de cobrança', () => {
    for (const i of ['acordar', 'dormir', null] as const) expect(recomendar(base({ intencao: i })).reason).not.toMatch(/deve|precisa|falhou|perdeu|meta|obrigad/i)
  })
})
