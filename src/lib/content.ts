import MiniSearch from 'minisearch'
import type { Asana, Familia, Tecnica } from './types'

const base = import.meta.env.BASE_URL
const cache = new Map<string, Promise<unknown>>()
function get<T>(arquivo: string): Promise<T> {
  if (!cache.has(arquivo)) cache.set(arquivo, fetch(`${base}content/${arquivo}`).then((r) => { if (!r.ok) throw new Error(`Conteúdo indisponível: ${arquivo}`); return r.json() }))
  return cache.get(arquivo) as Promise<T>
}
export const semDiacriticos = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export interface Catalogo { familias: Familia[]; asanas: Asana[]; porSlug: Map<string, Asana>; busca: MiniSearch<Asana> }
let catalogoP: Promise<Catalogo> | null = null
export function carregarCatalogo(): Promise<Catalogo> {
  catalogoP ??= get<{ familias: Familia[]; asanas: Asana[] }>('asanas.json').then((d) => {
    const busca = new MiniSearch<Asana>({
      idField: 'slug', fields: ['nome', 'nome_iast', 'nome_pt', 'aliasesTxt', 'significado'],
      processTerm: (t) => semDiacriticos(t), searchOptions: { prefix: true, fuzzy: 0.15, boost: { nome: 3, nome_pt: 2 } },
      extractField: (a, f) => (f === 'aliasesTxt' ? a.aliases.join(' ') : (a as unknown as Record<string, string>)[f]),
    })
    busca.addAll(d.asanas)
    return { ...d, porSlug: new Map(d.asanas.map((a) => [a.slug, a])), busca }
  })
  return catalogoP
}
export const carregarTecnicas = () => get<Tecnica[]>('tecnicas.json')
export interface CapIndice { slug: string; numero: number; titulo: string; grupo: string }
export type Bloco = { t: 'p' | 'h3' | 'nota'; x: string } | { t: 'ul' | 'ol' | 'check'; itens: string[] }
export interface Capitulo extends CapIndice { blocos: Bloco[]; fontes: { titulo: string; tipo: string }[]; nota_cultural: { texto: string; url: string } | null }
export const carregarIndiceConhecimento = () => get<CapIndice[]>('conhecimento/index.json')
export const carregarCapitulo = (slug: string) => get<Capitulo>(`conhecimento/${slug}.json`)
export interface Termo { slug: string; termo: string; definicao: string; pronuncia: string; capitulo: string }
export const carregarGlossario = () => get<Termo[]>('glossario.json')
export interface ManifestoImg { slug: string; arquivo: string; fonte: string; url_origem: string; autor: string; licenca: string; url_licenca: string; data_verificacao: string; sha256: string; modificacoes: string; texto_atribuicao: string }
export const carregarManifesto = () => get<ManifestoImg[]>('images.manifest.json').catch(() => [] as ManifestoImg[])
