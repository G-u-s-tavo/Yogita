// Falha o CI se: arquivo faltando, manifesto incompleto, licença não permitida ou imagem > 300 KB.
import fs from 'node:fs'
const p = 'public/content/images.manifest.json'
const m = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : []
const OK = /^(cc0|public domain|pd|cc[- ]by[- ]\d|cc[- ]by[- ]sa[- ]\d)/i
let erros = 0
for (const i of m) {
  for (const c of ['slug', 'arquivo', 'fonte', 'url_origem', 'autor', 'licenca', 'url_licenca', 'data_verificacao', 'sha256', 'texto_atribuicao']) if (!i[c] && c !== 'url_licenca') { console.error(`${i.slug}: campo ${c} ausente`); erros++ }
  if (!OK.test(i.licenca)) { console.error(`${i.slug}: licença não permitida (${i.licenca})`); erros++ }
  const f = `public/${i.arquivo}`
  if (!fs.existsSync(f)) { console.error(`${i.slug}: arquivo ${f} não existe`); erros++ } else if (fs.statSync(f).size > 300 * 1024) { console.error(`${i.slug}: maior que 300 KB`); erros++ }
}
console.log(`${m.length} imagens no manifesto; ${erros} problemas.`); process.exit(erros ? 1 : 0)
