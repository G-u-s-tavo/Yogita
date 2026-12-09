// Converte o Arquivo Mestre em JSON estruturado (public/content).
// Regra do projeto: nada de conteúdo de yoga inventado. Campos sem fonte ficam vazios e são sinalizados.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = fs.readFileSync(path.join(root, 'content-src/Yoga-e-Eu-Arquivo-Mestre.md'), 'utf8')
const outDir = path.join(root, 'public/content')
fs.mkdirSync(path.join(outDir, 'conhecimento'), { recursive: true })

const slugify = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// ---------- seções ----------
const sections = {}
let cur = null
for (const line of src.split('\n')) {
  const m = line.match(/^## (\d+)\. (.+)$/)
  if (m) { cur = { num: +m[1], titulo: m[2].trim(), lines: [] }; sections[cur.num] = cur; continue }
  if (cur) cur.lines.push(line)
}

// ---------- famílias ----------
const FAMILIAS = {
  '7.1': { id: 'em-pe', nome: 'Em pé e equilíbrio', esperado: 34 },
  '7.2': { id: 'sentadas', nome: 'Sentadas', esperado: 32 },
  '7.3': { id: 'ajoelhadas-quadris', nome: 'Ajoelhadas, flexões e quadris', esperado: 23 },
  '7.4': { id: 'apoios-solo', nome: 'Apoios e estabilidade no solo', esperado: 11 },
  '7.5': { id: 'extensoes', nome: 'Extensões da coluna', esperado: 21 },
  '7.6': { id: 'torcoes', nome: 'Torções', esperado: 10 },
  '7.7': { id: 'inversoes', nome: 'Inversões', esperado: 10 },
  '7.8': { id: 'equilibrios-bracos', nome: 'Equilíbrios sobre os braços', esperado: 13 },
  '7.9': { id: 'restaurativas', nome: 'Relaxamento e restaurativas', esperado: 10 },
}
const ALSO = [
  [/torç/i, 'torcoes'], [/restaurativ/i, 'restaurativas'], [/quadris/i, 'ajoelhadas-quadris'],
]
const catalogo = sections[7].lines
let famKey = null, famTexto = {}
const raw = []
for (const line of catalogo) {
  const h = line.match(/^### (7\.\d) /)
  if (h) { famKey = h[1]; famTexto[famKey] = { foco: '', estudar: '' }; continue }
  if (!famKey) continue
  const fo = line.match(/^Foco(?: de estudo)?: (.+)$/); if (fo) famTexto[famKey].foco = fo[1]
  if (/^Estudar /.test(line) || /^Para meditar, estudar/.test(line)) famTexto[famKey].estudar = line
  const it = line.match(/^(\d+)\. (.+)$/)
  if (it) raw.push({ famKey, ordem: +it[1], texto: it[2] })
}

// ---------- classificação conservadora (decisão editorial D-04, ver docs/DECISOES.md) ----------
const REQUER = new Set(['sirsasana','pincha-mayurasana','adho-mukha-vrksasana','vrischikasana','padma-sarvangasana','niralamba-sarvangasana','sarvangasana','halasana','karnapidasana','brahma-mudrasana','dwi-pada-rajakapotasana','kapotasana','pasasana','parivrtta-padmasana','supta-kurmasana','kurmasana','lolasana','tolasana'])
const AVANC = new Set(['hanumanasana','dwi-pada-viparita-dandasana','urdhva-dhanurasana','yogadandasana','akarnadhanurasana','laghu-vajrasana','parsva-dhanurasana','supta-padmasana','viparita-virabhadrasana','samakonasana'])
const INTERM = new Set(['mandukasana','supta-virasana','supta-vajrasana','natarajasana','utthita-hasta-padangusthasana','garudasana','ardha-chandrasana','parivrtta-ardha-chandrasana','virabhadrasana-iii','chaturanga-dandasana','vasisthasana','ardha-vasisthasana','purvottanasana','padmasana','ardha-padmasana','siddhasana','krounchasana','paripurna-navasana','ardha-navasana','paryankasana','dhanurasana','ustrasana','bhekasana','ardha-bhekasana','camatkarasana','chakravakasana','eka-pada-setu-bandha-sarvangasana','setu-bandha-sarvangasana','matsyasana','ardha-baddha-padmottanasana','ardha-baddha-padma-paschimottanasana','marichyasana-i','marichyasana-iii','parivrtta-janu-sirsasana','ardha-hanumanasana','eka-pada-rajakapotasana','agnistambhasana','dandayamana-yoga-mudrasana','dandayamana-bharmanasana','parivrtta-trikonasana','parivrtta-parsvakonasana','parivrtta-utkatasana','ardha-matsyendrasana','bharadvajasana-ii','parivrtta-upavistha-konasana','urdhva-prasarita-eka-padasana','anuvittasana','skandasana','ashwa-sanchalanasana','utthita-ashwa-sanchalanasana','samakonasana','parsva-upavistha-konasana','ardha-pincha-mayurasana','utthan-pristhasana','parsva-tadasana','shashank-bhujangasana','vyaghrasana','parsvottanasana','parighasana'])

const ALIASES = {
  phalakasana: ['Kumbhakasana'],
  'eka-pada-galavasana': ['Galavasana'],
}

function limpa(s) { return s.replace(/\*+/g, '').trim() }
const asanas = []
for (const r of raw) {
  const fam = FAMILIAS[r.famKey]
  const notaM = r.texto.match(/\*\((.+?)\)\*/)
  const nota = notaM ? notaM[1] : ''
  const corpo = r.texto.replace(/\s*\*\(.+?\)\*/, '').replace(/\.$/, '')
  const [nomeRaw, ...resto] = corpo.split(' — ')
  const nome = limpa(nomeRaw)
  const significado = limpa(resto.join(' — '))
  const slug = slugify(nome)
  const secundarias = []
  const tambem = nota.match(/também em ([^;)]+)/i)
  if (tambem) for (const [re, id] of ALSO) if (re.test(tambem[1])) secundarias.push(id)
  if (/versão restaurativa|restaurativa/i.test(nota) && !secundarias.includes('restaurativas') && fam.id !== 'restaurativas') secundarias.push('restaurativas')
  const variantes = []
  const inc = nota.match(/inclui (.+?)(?:;|$)/i); if (inc) variantes.push(inc[1].trim())
  const preparacao = r.texto.includes('preparação')
  let nota_nomenclatura = ''
  const nc = nota.match(/(não confundir com [^;]+|nome próximo de [^;]+|em alguns estilos[^;]+|muitas escolas[^;]+|alias:[^;]+|também chamada [^;]+|forma próxima de [^;]+)/i)
  if (nc) nota_nomenclatura = nc[1].replace(/^alias:\s*/i, 'Alias: ')
  const restaurativa = fam.id === 'restaurativas' || secundarias.includes('restaurativas')
  let nivel = 'base'
  if (REQUER.has(slug) || fam.id === 'equilibrios-bracos' || (fam.id === 'inversoes' && slug !== 'viparita-karani')) nivel = 'requer_instrucao'
  else if (AVANC.has(slug)) nivel = 'avancada'
  else if (INTERM.has(slug)) nivel = 'intermediaria'
  if (slug === 'viparita-karani') nivel = 'base'
  const pendente = slug === 'eka-pada-koundinyasana-i'
  asanas.push({
    slug, ordem: r.ordem, nome, nome_iast: '', nome_pt: significado ? significado.split(/ ou /)[0].replace(/^./, (c) => c.toUpperCase()) : '',
    aliases: ALIASES[slug] || [], familia: fam.id, familias_secundarias: secundarias,
    significado, descricao: '', acoes_regioes: '', adaptacoes: [], cuidados: [], simbolismo: '',
    nivel, restaurativa, inversao: fam.id === 'inversoes', equilibrio_bracos: fam.id === 'equilibrios-bracos',
    variantes: variantes.concat(preparacao ? ['Inclui forma preparatória'] : []), ver_tambem: [],
    nota_nomenclatura, fontes: [{ titulo: `Arquivo Mestre, seção ${r.famKey}`, tipo: 'arquivo_mestre' }],
    status: pendente ? 'ficha_pendente' : 'catalogo', imagem: null,
  })
}

// ---------- fichas técnicas (content-src/fichas.json, gerado por scripts/parse-pesquisa.py) ----------
const fichasPath = path.join(root, 'content-src/fichas.json')
const pesq = fs.existsSync(fichasPath) ? JSON.parse(fs.readFileSync(fichasPath, 'utf8')) : { fichas: [], notas: [], refs: {} }
const nk = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
// grafias diferentes entre pesquisa e catálogo (mesma postura)
const EQUIV = { ardhacandrasana: 'ardhachandrasana', parivrttaardhacandrasana: 'parivrttaardhachandrasana', utthitaasvasancalanasana: 'utthitaashwasanchalanasana' }
// versões apoiadas, preparatórias e apelidos: ficam DENTRO da ficha da postura-base
const VERSAO_DE = {
  ardhabaddhapadmottanasanacomapoio: ['ardhabaddhapadmottanasana', 'apoiada'], ekapadarajakapotasanapreparatoria: ['ekapadarajakapotasana', 'preparatoria'],
  ardhabhekasanapreparatoria: ['ardhabhekasana', 'preparatoria'], balasanacomapoio: ['balasana', 'apoiada'], suptabaddhakonasanacomapoio: ['suptabaddhakonasana', 'apoiada'],
  setubandharestaurativa: ['setubandhasarvangasana', 'apoiada'], matsyasanarestaurativa: ['matsyasana', 'apoiada'], viparitakaranicomapoio: ['viparitakarani', 'apoiada'],
  savasanacomapoio: ['savasana', 'apoiada'], parivrttamarichyasana: ['marichyasanaiii', 'variacao'], kumbhakasana: ['phalakasana', 'apelido'], galavasana: ['ekapadagalavasana', 'apelido'],
}
const GRUPO_SECAO = { 'em-pe': 'Posturas em pé', sentadas: 'Posturas sentadas', 'ajoelhadas-quadris': 'Posturas ajoelhadas', 'apoios-solo': 'Apoios', extensoes: 'Extensões da coluna', torcoes: 'Extensões da coluna', inversoes: 'Extensões da coluna', 'equilibrios-bracos': 'Equilíbrios', restaurativas: 'Relaxamento' }
const porChave = new Map()
for (const f of pesq.fichas) { const k = EQUIV[f.chave] ?? f.chave; (porChave.get(k) ?? porChave.set(k, []).get(k)).push(f) }
const divide = (t) => (t || '').split(/;\s+|(?<=[a-zà-ú\)])\.\s+(?=[A-ZÁ-Ú])/).map((x) => x.replace(/\.$/, '').trim()).filter(Boolean)
const cap = (t) => { const x = (t ?? '').trim(); return x ? x.replace(/^["“(]?[a-zà-ú]/, (c) => c.toUpperCase()) : x }
const fim = (t) => { const x = cap(t); return x && !/[.!?]$/.test(x) ? x + '.' : x }
const ficha = (f) => ({ titulo: f.titulo, traducao: f.traducao, etimologia: f.campos.significado ?? '', familia: f.campos.familia ?? '', descricao: fim(f.campos.descricao), acoes_regioes: fim(f.campos.acoes), adaptacoes: divide(f.campos.adaptacoes).map(fim), simbolismo: fim(f.campos.simbolismo) })
const duplicadas = [], usados = new Set()
for (const a of asanas) {
  const lista = porChave.get(nk(a.nome)) ?? []
  if (!lista.length) continue
  const fs_ = lista.length > 1 ? (duplicadas.push(a.nome), lista.find((f) => (f.secao ?? '').startsWith(GRUPO_SECAO[a.familia] ?? '#')) ?? lista[0]) : lista[0]
  lista.forEach((f) => usados.add(f))
  const f = ficha(fs_)
  Object.assign(a, { nome_iast: f.titulo, etimologia: f.etimologia, familia_ficha: f.familia, descricao: f.descricao, acoes_regioes: f.acoes_regioes, adaptacoes: f.adaptacoes, simbolismo: f.simbolismo })
  if (!a.nome_pt && f.traducao) a.nome_pt = f.traducao
  a.versoes = []
  const sec = fs_.secao ?? ''
  const refs = pesq.refs[sec] ?? []
  a.fontes = [{ titulo: 'Pesquisa de Ásanas: fichas técnicas e auditoria do catálogo (documento do projeto)', tipo: 'pesquisa' }, { titulo: 'Arquivo Mestre Yoga & Eu', tipo: 'arquivo_mestre' }, ...refs.map((r) => ({ titulo: r.replace(/\s+/g, ' '), tipo: 'referencia_da_secao' }))]
  a.status = f.descricao && f.acoes_regioes && f.adaptacoes.length ? 'ficha_completa' : 'ficha_pendente'
}
const porNk = new Map(asanas.map((a) => [nk(a.nome), a]))
const semDestino = []
for (const f of pesq.fichas) {
  if (usados.has(f)) continue
  const v = VERSAO_DE[f.chave]
  const base = v ? porNk.get(v[0]) : undefined
  if (!base) { semDestino.push(f.titulo); continue }
  base.versoes ??= []; base.versoes.push({ tipo: v[1], ...ficha(f) }); usados.add(f)
  if (v[1] === 'apoiada') base.restaurativa = base.restaurativa || false
}
for (const a of asanas) a.versoes ??= []

// notas de seção → famílias
const FAM_DA_SECAO = { 'Posturas em pé e de equilíbrio': 'em-pe', 'Posturas sentadas': 'sentadas', 'Posturas ajoelhadas, flexões e abertura dos quadris': 'ajoelhadas-quadris', 'Apoios, extensões e estabilidade no solo': 'apoios-solo', 'Equilíbrios sobre os braços': 'equilibrios-bracos', 'Relaxamento e posturas restaurativas': 'restaurativas' }
const notasPorFamilia = {}
let grupoExt = 'extensoes'
for (const n of pesq.notas) {
  let fam = FAM_DA_SECAO[n.secao]
  if (!fam && (n.secao ?? '').startsWith('Extensões')) {
    if (n.tipo === 'Foco' && /^rotação/i.test(n.texto)) grupoExt = 'torcoes'
    if (n.tipo === 'Foco' && /^orientação espacial/i.test(n.texto)) grupoExt = 'inversoes'
    fam = grupoExt
  }
  if (!fam) continue
  const chave = /segurança/i.test(n.tipo) ? 'seguranca' : /nomenclatura/i.test(n.tipo) ? 'nomenclatura' : /ler as fichas/i.test(n.tipo) ? 'como_ler' : /chakras/i.test(n.tipo) ? 'simbolismo' : /princípio/i.test(n.tipo) ? 'principio' : /foco/i.test(n.tipo) ? 'foco' : 'outras'
  ;((notasPorFamilia[fam] ??= {})[chave] ??= []).push(chave === 'foco' ? n.texto : fim(n.texto))
}

// ---------- auditoria ----------
const porFamilia = {}
for (const a of asanas) porFamilia[a.familia] = (porFamilia[a.familia] || 0) + 1
const slugs = new Set(asanas.map((a) => a.slug))
if (slugs.size !== asanas.length) throw new Error('Slugs duplicados: ' + asanas.length + ' vs ' + slugs.size)
for (const [k, f] of Object.entries(FAMILIAS)) if (porFamilia[f.id] !== f.esperado) throw new Error(`Família ${f.id}: ${porFamilia[f.id]} != ${f.esperado}`)
if (asanas.length !== 164) throw new Error('Esperadas 164 posturas, achei ' + asanas.length)

const familias = Object.entries(FAMILIAS).map(([k, f]) => ({
  id: f.id, nome: f.nome, secao: k, total: porFamilia[f.id], foco: famTexto[k].foco, estudar: famTexto[k].estudar, notas: notasPorFamilia[f.id] ?? {},
}))
fs.writeFileSync(path.join(outDir, 'asanas.json'), JSON.stringify({ versao: 1, total: asanas.length, familias, asanas }, null, 1))

// ---------- capítulos de conhecimento ----------
const GRUPOS = { 1: 'historia', 2: 'filosofia', 3: 'caminhos', 4: 'corpo-sutil', 5: 'mantras-mudras', 6: 'respiracao', 8: 'beneficios', 9: 'beneficios', 10: 'meditacao', 11: 'praticas', 12: 'cotidiano', 13: 'plano', 14: 'cuidados', 15: 'referencias' }
function blocos(lines) {
  const out = []; let ul = null, ol = null, par = []
  const flush = () => { if (par.length) { out.push({ t: 'p', x: par.join(' ') }); par = [] } ; ul = null; ol = null }
  for (const l of lines) {
    if (!l.trim()) { flush(); continue }
    if (/^---+$/.test(l.trim())) { flush(); continue }
    let m
    if ((m = l.match(/^### (.+)$/))) { flush(); out.push({ t: 'h3', x: m[1] }); continue }
    if ((m = l.match(/^> (.+)$/))) { flush(); out.push({ t: 'nota', x: m[1] }); continue }
    if ((m = l.match(/^- \[ \] (.+)$/))) { if (par.length) flush(); if (!ul || ul.t !== 'check') { ul = { t: 'check', itens: [] }; out.push(ul) } ul.itens.push(m[1]); continue }
    if ((m = l.match(/^- (.+)$/))) { if (par.length) flush(); if (!ul || ul.t !== 'ul') { ul = { t: 'ul', itens: [] }; out.push(ul) } ul.itens.push(m[1]); continue }
    if ((m = l.match(/^\d+\. (.+)$/))) { if (par.length) flush(); if (!ol) { ol = { t: 'ol', itens: [] }; out.push(ol) } ol.itens.push(m[1]); continue }
    par.push(l.trim())
  }
  flush(); return out
}
const capitulos = []
for (const [n, s] of Object.entries(sections)) {
  const num = +n
  if (num === 7 || num === 16) continue
  const cap = { slug: slugify(s.titulo), numero: num, titulo: s.titulo, grupo: GRUPOS[num], blocos: blocos(s.lines), fontes: [{ titulo: 'Arquivo Mestre Yoga & Eu', tipo: 'arquivo_mestre' }], nota_cultural: null }
  capitulos.push(cap)
  fs.writeFileSync(path.join(outDir, 'conhecimento', `${cap.slug}.json`), JSON.stringify(cap, null, 1))
}
fs.writeFileSync(path.join(outDir, 'conhecimento/index.json'), JSON.stringify(capitulos.map(({ slug, numero, titulo, grupo }) => ({ slug, numero, titulo, grupo })), null, 1))

// ---------- glossário (termos em negrito com definição no próprio arquivo) ----------
const gloss = new Map()
for (const cap of capitulos) {
  const scan = (txt) => {
    const m = txt.match(/^\*\*([^*]+?)\*\*\s*(?:[:—-]\s*)?(.+)$/) || txt.match(/^\*\*([^*:]+):\*\*\s*(.+)$/)
    if (!m) return
    let termo = m[1].replace(/:$/, '').trim(); let def = m[2].replace(/^[:—-]\s*/, '').trim()
    if (termo.includes(' — ')) { const [t, ...d] = termo.split(' — '); termo = t.trim(); def = d.join(' — ') + ': ' + def }
    if (termo.length > 40 || !def) return
    const slug = slugify(termo); if (!gloss.has(slug)) gloss.set(slug, { slug, termo, definicao: def.replace(/\*+/g, ''), pronuncia: '', capitulo: cap.slug })
  }
  for (const b of cap.blocos) { if (b.itens) b.itens.forEach(scan); else if (b.x) scan(b.x) }
}
// mudras e itens "Nome — significado" sem negrito
for (const cap of capitulos.filter((c) => c.grupo === 'mantras-mudras')) {
  for (const b of cap.blocos) if (b.t === 'ul') for (const it of b.itens) {
    const m = it.match(/^([A-Z][\w\s'ā-ū]+Mudra) — (.+?)\.?$/); if (m) { const slug = slugify(m[1]); if (!gloss.has(slug)) gloss.set(slug, { slug, termo: m[1], definicao: m[2], pronuncia: '', capitulo: cap.slug }) }
  }
}
const glossario = [...gloss.values()].sort((a, b) => a.termo.localeCompare(b.termo, 'pt'))
fs.writeFileSync(path.join(outDir, 'glossario.json'), JSON.stringify(glossario, null, 1))

// ---------- técnicas (pranayama e meditação) ----------
const OCULTAS = { kapalabhati: 'Expirações ativas e vigorosas.', bhastrika: 'Respiração vigorosa.', kumbhaka: 'Retenção ou suspensão respiratória.' }
const padroes = { // parâmetros ajustáveis da interface, NÃO prescrição (decisão D-07)
  dirgha: [4, 0, 6, 0], 'nadi-shodhana': [4, 0, 4, 0], 'anulom-vilom': [4, 0, 4, 0], ujjayi: [4, 0, 4, 0], bhramari: [4, 0, 6, 0], 'sama-vritti': [4, 0, 4, 0], sheetali: [4, 0, 4, 0],
}
const tecnicas = []
for (const b of capitulos.find((c) => c.numero === 6).blocos.filter((b) => b.t === 'ul')) for (const it of b.itens) {
  const m = it.match(/^\*\*(.+?):\*\*\s*(.+)$/); if (!m) continue
  const nome = m[1].replace(/\s*\(.*\)/, ''); const slug = slugify(nome.split(' e ')[0])
  const oculta = Object.keys(OCULTAS).some((k) => slug.startsWith(k))
  tecnicas.push({ slug, nome: m[1], tipo: 'pranayama', descricao: m[2].replace(/\.$/, ''), oculta_por_padrao: oculta, cuidado: oculta ? 'Respirações vigorosas e retenções prolongadas não são pontos de partida; podem causar tontura ou mal-estar e não devem ser forçadas.' : '', padrao: oculta ? null : (padroes[slug] || null), fonte: 'Arquivo Mestre, seção 6' })
}
const med = capitulos.find((c) => c.numero === 10).blocos.filter((b) => b.t === 'ul').flatMap((b) => b.itens)
for (const it of med) {
  const [nome, ...d] = it.replace(/\.$/, '').split(': '); tecnicas.push({ slug: slugify(nome), nome, tipo: 'meditacao', descricao: d.join(': '), oculta_por_padrao: false, cuidado: '', padrao: null, fonte: 'Arquivo Mestre, seção 10' })
}
fs.writeFileSync(path.join(outDir, 'tecnicas.json'), JSON.stringify(tecnicas, null, 1))

// ---------- AUDITORIA ----------
const vazios = ['descricao', 'acoes_regioes', 'simbolismo', 'nome_iast'].map((c) => `- ${c}: ${asanas.filter((a) => !a[c]).length} vazias`)
const niveis = {}; asanas.forEach((a) => (niveis[a.nivel] = (niveis[a.nivel] || 0) + 1))
const stat = {}; asanas.forEach((a) => (stat[a.status] = (stat[a.status] || 0) + 1))
const comVersao = asanas.filter((a) => a.versoes.length)
const md = `# Auditoria do catálogo

Gerado por \`scripts/ingest-content.mjs\` (a partir de \`content-src/Yoga-e-Eu-Arquivo-Mestre.md\` e \`content-src/fichas.json\`, extraído do PDF de pesquisa por \`scripts/parse-pesquisa.py\`). Não editar à mão.

## Contagens por família (soma ${asanas.length})

| Família | Esperado | Ingerido |
|---|---|---|
${familias.map((f) => `| ${f.nome} | ${FAMILIAS[f.secao].esperado} | ${f.total} |`).join('\n')}
| **Total** | 164 | **${asanas.length}** |

## Cruzamento com a pesquisa
- Fichas no PDF: ${pesq.fichas.length}. Posturas do catálogo com ficha completa: ${stat.ficha_completa ?? 0} de ${asanas.length}.
- Status: ${Object.entries(stat).map(([k, v]) => `${k} ${v}`).join(', ')}.
- Fichas encaixadas como **versão dentro da postura-base** (apoiada, preparatória ou apelido): ${comVersao.length} posturas, ${comVersao.reduce((n, a) => n + a.versoes.length, 0)} versões.
- Fichas da pesquisa **sem destino** no catálogo: ${semDestino.length ? semDestino.join(', ') : 'nenhuma'}.
- Posturas do catálogo **sem ficha** na pesquisa: ${asanas.filter((a) => a.status === 'ficha_pendente').map((a) => a.nome).join(', ') || 'nenhuma'}.
- Fichas duplicadas na pesquisa (resolvidas pela seção da família): ${duplicadas.join(', ') || 'nenhuma'}.
- Grafias reconciliadas: Ardha Candrāsana → Ardha Chandrasana, Parivṛtta Ardha Candrāsana → Parivrtta Ardha Chandrasana, Utthita Aśva Sañcālanāsana → Utthita Ashwa Sanchalanasana.

## Níveis atribuídos (decisão editorial D-04)
${Object.entries(niveis).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

## Campos vazios (de ${asanas.length})
${vazios.join('\n')}
- cuidados por postura: ${asanas.filter((a) => !a.cuidados.length).length} vazias. A pesquisa traz cuidados por família (notas de segurança), exibidos na aba Cuidados.

## Links de referência
A pesquisa e o Arquivo Mestre citam fontes pelo nome, sem URL. Nenhum link foi inventado.

## Pronúncia do glossário
${glossario.length} termos extraídos; o campo \`pronuncia\` segue vazio porque nenhum material traz pronúncia.
`
fs.writeFileSync(path.join(root, 'docs/AUDITORIA_CATALOGO.md'), md)
console.log('ok', asanas.length, 'posturas', capitulos.length, 'capítulos', glossario.length, 'termos', tecnicas.length, 'técnicas', niveis)
