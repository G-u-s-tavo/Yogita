# Publicar

## 1. Enviar o código (comando seu: precisa do seu login do GitHub)
O histórico local já foi unido ao commit inicial do repositório, então o envio é um avanço simples, sem `--force`:
```bash
cd Yogita            # pasta descompactada do zip
git push -u origin main
```
Se o Git pedir senha, use um *Personal Access Token* (Settings → Developer settings → Tokens, escopo `repo`) ou `gh auth login`.

## 2. GitHub Pages
Settings → Pages → **Source: GitHub Actions**. Não há segredos a cadastrar: a URL e a chave publicável do Supabase estão no `.env` versionado.
O workflow `ci-deploy.yml` roda ingestão, tipos, testes, contraste, E2E em 3 larguras, build e publica em `https://g-u-s-tavo.github.io/Yogita/`.

## 3. Supabase
Siga `docs/SUPABASE.md` (URLs de redirecionamento).

## 4. Extras
- `keepalive.yml` chama `rpc/keepalive` a cada 3 dias para o projeto gratuito não pausar.
- O repositório se chama `Yogita`; se mudar o nome, defina `VITE_BASE=/NovoNome/` no build.
- Imagens livres: Actions → “Curadoria de imagens livres” abre um PR com manifesto para revisão.

## Rodar localmente
`npm install` e `npm run dev` abrem em `http://localhost:5173/`. Para testar o build final: `npm run build && npm run preview` (abre em `http://localhost:4173/Yogita/`).
