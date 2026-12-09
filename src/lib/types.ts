export type Nivel = 'base' | 'intermediaria' | 'avancada' | 'requer_instrucao'
export interface Asana {
  slug: string; ordem: number; nome: string; nome_iast: string; nome_pt: string; aliases: string[]
  familia: string; familias_secundarias: string[]; significado: string; descricao: string; acoes_regioes: string
  adaptacoes: string[]; cuidados: string[]; simbolismo: string; nivel: Nivel; restaurativa: boolean
  inversao: boolean; equilibrio_bracos: boolean; variantes: string[]; ver_tambem: string[]
  nota_nomenclatura: string; fontes: { titulo: string; tipo: string; url?: string }[]
  status: 'catalogo' | 'ficha_completa' | 'ficha_pendente'; imagem: string | null
  etimologia?: string; familia_ficha?: string; versoes?: Versao[]
}
export interface Versao { tipo: 'apoiada' | 'preparatoria' | 'apelido' | 'variacao'; titulo: string; traducao: string; etimologia: string; descricao: string; acoes_regioes: string; adaptacoes: string[]; simbolismo: string }
export interface Familia { id: string; nome: string; secao: string; total: number; foco: string; estudar: string; notas?: Partial<Record<'foco' | 'como_ler' | 'seguranca' | 'nomenclatura' | 'simbolismo' | 'principio' | 'outras', string[]>> }
export interface Tecnica {
  slug: string; nome: string; tipo: 'pranayama' | 'meditacao'; descricao: string; oculta_por_padrao: boolean
  cuidado: string; padrao: [number, number, number, number] | null; fonte: string
}
export type BlocoTipo = 'asana' | 'respiracao' | 'meditacao' | 'repouso'
export interface Block { tipo: BlocoTipo; slug: string; minutos: number; adaptacao?: string }
export interface Base { id: string; user_id?: string | null; client_id?: string; created_at: string; updated_at: string; deleted_at: string | null }
export interface Session extends Base {
  titulo: string; tipo: string; data_planejada: string | null; concluida_em: string | null
  duracao_min: number; intensidade: number; nota: string; blocks: Block[]
}
export interface Checkin extends Base { quando: string; energia: number; conforto: number; humor: string; areas_atencao: string[]; nota: string }
export interface Journal extends Base { titulo: string; texto: string; vinculo_tipo: string | null; vinculo_slug: string | null }
export interface Goal extends Base { titulo: string; descricao: string; tipo: string; status: string; inicio: string | null; fim: string | null }
export interface Routine extends Base { titulo: string; blocks: Block[]; intensidade: number; duracao_min: number }
export interface WeeklyItem extends Base { dia: number; ordem: number; titulo: string; session_id: string | null; routine_id: string | null }
export interface Project extends Base { titulo: string; descricao: string; checklist: { texto: string; feito: boolean }[] }
export interface Favorite extends Base { item_type: string; item_slug: string }
export interface Profile extends Base {
  nome: string; avatar_path: string | null; fuso: string; idioma: string; tema: 'claro' | 'escuro' | 'auto'
  onboarding: Record<string, unknown>; preferencias: Preferencias
}
export interface Preferencias {
  reduzir_movimento: boolean; tamanho_texto: number; intensidade: number; duracao: number
  objetivos: string[]; areas_atencao: string[]; lembretes: boolean; limpar_ao_sair: boolean; experiencia: 'nova' | 'alguma' | 'regular'
  audio: boolean; haptico: boolean
}
export const TABELAS = ['profiles', 'goals', 'sessions', 'routines', 'weekly_plan', 'projects', 'checkins', 'journal_entries', 'favorites'] as const
export type Tabela = (typeof TABELAS)[number]
export const APPEND_ONLY: Tabela[] = ['checkins']
export const PREFS_PADRAO: Preferencias = {
  reduzir_movimento: false, tamanho_texto: 100, intensidade: 2, duracao: 10, objetivos: [], areas_atencao: [],
  lembretes: false, limpar_ao_sair: false, experiencia: 'nova', audio: false, haptico: false,
}
