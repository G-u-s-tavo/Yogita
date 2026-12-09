// Curadoria de imagens livres (Wikimedia Commons). Roda no GitHub Actions (precisa de rede aberta).
// Aceita só: CC0, domínio público, CC BY, CC BY-SA. Recusa NC, ND, GFDL e "uso justo".
// Dedup por sha256; recusa menos de 600 px no lado menor; gera WebP (sharp) em public/img/{slug}.webp
// e escreve public/content/images.manifest.json. Postura sem imagem aceitável continua com a ilustração do app.
import fs from 'node:fs'
import crypto from 'node:crypto'

const ACEITAS = [/^cc0/i, /^public domain/i, /^pd/i, /^cc[- ]by[- ]\d/i, /^cc[- ]by[- ]sa[- ]\d/i]
const RECUSADAS = /nc|nd|gfdl|fair use/i
const asanas = JSON.parse(fs.readFileSync('public/content/asanas.json', 'utf8')).asanas
const limite = +(process.argv[2] ?? 40) // por execução; o workflow roda em lotes
const manifestoPath = 'public/content/images.manifest.json'
const manifesto = fs.existsSync(manifestoPath) ? JSON.parse(fs.readFileSync(manifestoPath, 'utf8')) : []
const feitos = new Set(manifesto.map((m) => m.slug)); const hashes = new Set(manifesto.map((m) => m.sha256))
const UA = { 'User-Agent': 'YogitaImageCurator/1.0 (https://github.com/G-u-s-tavo/Yogita)' }
const api = (p) => fetch('https://commons.wikimedia.org/w/api.php?format=json&origin=*&' + p, { headers: UA }).then((r) => r.json())
const sharp = (await import('sharp').catch(() => null))?.default
if (!sharp) { console.error('Instale sharp: npm i --no-save sharp'); process.exit(1) }
fs.mkdirSync('public/img', { recursive: true })
let n = 0
for (const a of asanas) {
  if (n >= limite) break
  if (feitos.has(a.slug)) continue
  n++
  const termo = `${a.nome} yoga pose`
  const busca = await api(`action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:bitmap ' + termo)}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1200`)
  for (const pg of Object.values(busca.query?.pages ?? {})) {
    const ii = pg.imageinfo?.[0]; if (!ii) continue
    const meta = ii.extmetadata ?? {}; const lic = (meta.LicenseShortName?.value ?? '').trim()
    if (!lic || RECUSADAS.test(lic.replace(/^cc[- ]by[- ]sa/i, 'cc-by-sa')) && !/^cc[- ]by(-sa)?[- ]\d/i.test(lic)) continue
    if (!ACEITAS.some((re) => re.test(lic))) continue
    if (Math.min(ii.width, ii.height) < 600) continue
    // o título do arquivo precisa citar a postura; evita imagens aleatórias
    const titulo = pg.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    if (!titulo.includes(a.slug.split('-')[0])) continue
    const buf = Buffer.from(await (await fetch(ii.thumburl ?? ii.url, { headers: UA })).arrayBuffer())
    const h = crypto.createHash('sha256').update(buf).digest('hex'); if (hashes.has(h)) continue
    const out = await sharp(buf).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
    if (out.length > 300 * 1024) continue
    fs.writeFileSync(`public/img/${a.slug}.webp`, out); hashes.add(h)
    const autor = (meta.Artist?.value ?? 'autor desconhecido').replace(/<[^>]+>/g, '').trim()
    manifesto.push({ slug: a.slug, arquivo: `img/${a.slug}.webp`, fonte: 'Wikimedia Commons', url_origem: ii.descriptionurl, autor, licenca: lic, url_licenca: meta.LicenseUrl?.value ?? '', data_verificacao: new Date().toISOString().slice(0, 10), sha256: h, modificacoes: 'redimensionada e convertida para WebP', texto_atribuicao: `“${pg.title.replace(/^File:/, '')}” por ${autor}, ${lic}.` })
    break
  }
  await new Promise((r) => setTimeout(r, 400))
}
fs.writeFileSync(manifestoPath, JSON.stringify(manifesto, null, 1))
console.log(`${manifesto.length} imagens no manifesto (${n} posturas tentadas).`)
