# Yogita

Ecossistema digital: organização de sessões de exercício físico, respiratório e meditativo para yoga.

Plataforma digital para aprender, praticar e organizar a yoga: Hoje, Estúdio, Jardim de ásanas (164 posturas), Respirar e meditar, Conhecimento, Jornada e Perfil. Sem cobrança, sem competição.

**Stack:** React + TypeScript + Vite, HashRouter, IndexedDB (Dexie) com sincronização para Supabase (Auth PKCE, Postgres com RLS, Storage). Site estático publicado no GitHub Pages.

## Começar
```bash
npm install
npm run dev      # abre em http://localhost:5173/
```
O arquivo `.env` já aponta para o projeto Supabase "Yogita" (URL e chave publicável, públicas por desenho). Para rodar só no aparelho, sem conta, deixe `VITE_SUPABASE_URL` vazio em um `.env.local`.
Scripts: `ingest` (Arquivo Mestre + fichas da pesquisa → JSON; `python3 scripts/parse-pesquisa.py` refaz `content-src/fichas.json` a partir do PDF), `test`, `typecheck`, `contrast`, `check:images`, `curate:images`, `build`. E2E: `npx playwright test`.

## Documentação
- `docs/PLANO.md` plano de implementação e status por etapa
- `docs/DECISOES.md` decisões (ADRs) e decisões editoriais
- `docs/SUPABASE.md` criar o projeto, aplicar migrações, Auth e segredos
- `docs/DEPLOY.md` publicar no GitHub Pages e keep-alive
- `docs/QA.md` testes, acessibilidade, performance, segurança e pendências
- `docs/AUDITORIA_CATALOGO.md` gerado pelo `ingest`

O Yogita não é aconselhamento médico.
