import type { Asana, Block, Preferencias, Session, Tecnica } from './types'

export type Intencao = 'acordar' | 'soltar' | 'foco' | 'acalmar' | 'dormir'
export interface Entrada {
  intencao: Intencao | null; energia?: number | null; conforto?: number | null
  prefs: Pick<Preferencias, 'intensidade' | 'duracao' | 'areas_atencao' | 'experiencia'>
  historico: Pick<Session, 'concluida_em' | 'blocks'>[]; favoritos: string[]
  catalogo: Asana[]; tecnicas: Tecnica[]; hoje?: Date; variante?: number
}
export interface Sugestao { titulo: string; duracao_min: number; intensidade: number; blocks: Block[] }
export interface Saida { session: Sugestao; reason: string; regras: string[] }

/** Áreas de atenção → famílias excluídas das sugestões automáticas (filtro conservador, não é orientação médica). */
export const AREAS_ATENCAO: { id: string; rotulo: string; exclui: string[] }[] = [
  { id: 'pescoco', rotulo: 'Pescoço', exclui: ['inversoes'] },
  { id: 'ombros-punhos', rotulo: 'Ombros e punhos', exclui: ['apoios-solo', 'equilibrios-bracos'] },
  { id: 'lombar', rotulo: 'Lombar', exclui: ['extensoes', 'torcoes'] },
  { id: 'joelhos', rotulo: 'Joelhos', exclui: ['ajoelhadas-quadris', 'sentadas'] },
  { id: 'quadris', rotulo: 'Quadris', exclui: ['ajoelhadas-quadris'] },
  { id: 'pulsos-pressao', rotulo: 'Pressão ou tontura', exclui: ['inversoes', 'em-pe'] },
]
export const INTENCOES: { id: Intencao; rotulo: string }[] = [
  { id: 'acordar', rotulo: 'Acordar o corpo' }, { id: 'soltar', rotulo: 'Soltar o corpo' }, { id: 'foco', rotulo: 'Foco' },
  { id: 'acalmar', rotulo: 'Acalmar' }, { id: 'dormir', rotulo: 'Preparar para dormir' },
]
const FAMILIAS_POR_INTENCAO: Record<Intencao, string[]> = {
  acordar: ['em-pe', 'extensoes', 'ajoelhadas-quadris'], soltar: ['ajoelhadas-quadris', 'torcoes', 'sentadas'],
  foco: ['em-pe', 'sentadas'], acalmar: ['restaurativas', 'ajoelhadas-quadris'], dormir: ['restaurativas'],
}
const RESPIRACAO_SUAVE = ['respiracao-completa', 'sama-vritti', 'bhramari', 'nadi-shodhana']
const MEDITACAO_SIMPLES = ['meditacao-com-a-respiracao', 'antar-mouna', 'yoga-nidra']

/** Filtro duro: o que nunca entra numa sugestão automática. */
export function postura_segura(a: Asana): boolean {
  if (a.nivel === 'avancada' || a.nivel === 'requer_instrucao') return false
  if (a.equilibrio_bracos) return false
  if (a.inversao && a.slug !== 'viparita-karani') return false
  if (a.nivel !== 'base') return false
  return a.status !== 'ficha_pendente'
}
export function tecnica_segura(t: Tecnica): boolean {
  return !t.oculta_por_padrao && !/kumbhaka|kapalabhati|bhastrika/.test(t.slug) && (t.tipo === 'meditacao' || t.padrao !== null)
}
const dia = (d: Date) => d.toISOString().slice(0, 10)
// gerador determinístico para o resultado ser estável no mesmo dia e mudar quando a pessoa troca
function rng(seed: string) { let h = 2166136261; for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000 } }

export function recomendar(e: Entrada): Saida {
  const hoje = e.hoje ?? new Date()
  const regras: string[] = []
  const baixa = (e.energia != null && e.energia <= 2) || (e.conforto != null && e.conforto <= 2)
  const semDados = e.historico.length === 0 && !e.intencao && e.energia == null
  if (baixa) regras.push('R1')
  let intencao: Intencao = e.intencao ?? 'acalmar'
  if (baixa && (intencao === 'acordar' || intencao === 'foco')) { intencao = 'acalmar'; regras.push('R1-troca-de-intencao') }
  if (e.intencao) regras.push('R2')

  // R3 + R4: filtros de segurança e de áreas de atenção
  const excl = new Set(AREAS_ATENCAO.filter((a) => e.prefs.areas_atencao.includes(a.id)).flatMap((a) => a.exclui))
  if (excl.size) regras.push('R4')
  const seguras = e.catalogo.filter((a) => postura_segura(a) && !excl.has(a.familia))
  regras.push('R3')

  // R5: variar e favorecer favoritos
  const recentes = new Set(e.historico.filter((s) => s.concluida_em && (hoje.getTime() - new Date(s.concluida_em).getTime()) < 2 * 864e5).flatMap((s) => s.blocks.map((b) => b.slug)))
  const fav = new Set(e.favoritos)
  const r = rng(`${dia(hoje)}|${intencao}|${e.variante ?? 0}`)

  // duração e intensidade
  let duracao = Math.max(5, Math.min(30, e.prefs.duracao || 10)); let intensidade = Math.max(1, Math.min(5, e.prefs.intensidade || 2))
  if (baixa) { duracao = Math.max(5, Math.round(duracao * 0.7)); intensidade = Math.min(intensidade, 2) }
  if (semDados) { duracao = Math.min(15, Math.max(5, duracao)); regras.push('R7'); intensidade = Math.min(intensidade, 2) }
  intensidade = intensidade > 3 && e.prefs.experiencia === 'nova' ? 3 : intensidade

  const preferidas = baixa ? ['restaurativas'] : semDados ? ['restaurativas', 'em-pe', 'ajoelhadas-quadris'] : FAMILIAS_POR_INTENCAO[intencao]
  const pontua = (a: Asana) => {
    let p = r() * 0.6
    const afinidade = preferidas.indexOf(a.familia); if (afinidade >= 0) p += 2 - afinidade * 0.3
    if (a.restaurativa && (baixa || intencao === 'dormir' || intencao === 'acalmar' || semDados)) p += 1.5
    if (fav.has(a.slug)) p += 1
    if (recentes.has(a.slug)) p -= 1.2
    if (/^savasana$/.test(a.slug)) p -= 5 // fica reservado para o repouso final
    return p
  }
  const nPosturas = Math.max(2, Math.min(8, Math.round((duracao - 4) / 2.2)))
  const escolhidas = [...seguras].sort((a, b) => pontua(b) - pontua(a)).slice(0, nPosturas)

  const tecnicasOk = e.tecnicas.filter(tecnica_segura)
  const resp = tecnicasOk.filter((t) => t.tipo === 'pranayama' && RESPIRACAO_SUAVE.includes(t.slug))
  const resp1 = resp.length ? resp[Math.floor(r() * resp.length)] : undefined
  const med = tecnicasOk.filter((t) => t.tipo === 'meditacao' && MEDITACAO_SIMPLES.includes(t.slug))
  const med1 = !semDados && (intencao === 'foco' || intencao === 'acalmar') && !baixa && duracao >= 10 && med.length ? med[Math.floor(r() * med.length)] : undefined

  const blocks: Block[] = []
  const minRep = duracao >= 10 ? 2 : 1
  const minResp = resp1 ? (duracao >= 10 ? 2 : 1) : 0
  const minMed = med1 ? 2 : 0
  const restante = Math.max(escolhidas.length, duracao - minRep - minResp - minMed)
  const porPostura = Math.max(1, Math.round(restante / Math.max(1, escolhidas.length)))
  if (resp1) blocks.push({ tipo: 'respiracao', slug: resp1.slug, minutos: minResp })
  for (const a of escolhidas) blocks.push({ tipo: 'asana', slug: a.slug, minutos: porPostura, adaptacao: baixa || a.restaurativa ? 'Versão apoiada, com almofadas, se quiser' : undefined })
  if (med1) blocks.push({ tipo: 'meditacao', slug: med1.slug, minutos: minMed })
  blocks.push({ tipo: 'repouso', slug: 'savasana', minutos: minRep })

  const total = blocks.reduce((s, b) => s + b.minutos, 0)
  const rotulo = INTENCOES.find((i) => i.id === intencao)!.rotulo.toLowerCase()
  const nPost = escolhidas.length
  const comResp = resp1 ? ' com respiração suave' : ''
  const partes: string[] = []
  if (semDados) partes.push(`Ainda não conheço seu ritmo, então montei uma prática curta e acolhedora de cerca de ${total} min.`)
  else if (baixa) partes.push(`Você está com ${e.energia != null && e.energia <= 2 ? 'pouca energia' : 'o corpo pedindo cuidado'} hoje; escolhi respiração suave e ${nPost} posturas restaurativas, em cerca de ${total} min.`)
  else if (e.intencao) partes.push(`Você quer ${rotulo}; escolhi ${nPost} posturas${comResp}, em cerca de ${total} min.`)
  else partes.push(`Montei ${nPost} posturas${comResp} a partir das suas preferências, em cerca de ${total} min.`)
  if (!semDados && escolhidas.some((a) => fav.has(a.slug))) partes.push('Incluí uma das suas favoritas.')
  if (excl.size) partes.push('Deixei de fora o que você pediu para evitar.')
  const reason = partes.join(' ')
  return { session: { titulo: semDados ? 'Prática curta para agora' : `Prática para ${rotulo}`, duracao_min: total, intensidade, blocks }, reason, regras }
}
