# Supabase

**Projeto:** `Yogita` (ref `khmolnmaoojneiloffrx`, região us-east-1) — URL `https://khmolnmaoojneiloffrx.supabase.co`.

## Já feito
- Migrações `0001_init.sql` e `0002_grants.sql` aplicadas: 11 tabelas com RLS ligada e forçada, políticas por `user_id = auth.uid()`, bucket privado `user-files`, funções `excluir_minha_conta()` e `keepalive()`.
- Teste de isolamento rodado no banco real (transação desfeita no fim): o usuário B não lê, altera, apaga nem insere como A; check-ins não podem ser alterados. Nenhum dado de teste ficou.
- `.env` do repositório aponta para o projeto (URL e chave publicável `sb_publishable_…`; públicas por desenho). A `service_role` nunca entra no repositório.
- Aviso do linter de segurança (esperado): `excluir_minha_conta()` é executável por usuários logados. É intencional; a função só apaga `auth.uid()`.

## Falta fazer no painel (não há ferramenta para isso aqui)
Authentication → URL Configuration:
- **Site URL:** `https://g-u-s-tavo.github.io/Yogita/`
- **Redirect URLs:** `https://g-u-s-tavo.github.io/Yogita/**` e `http://localhost:5173/**`

Authentication → Providers → Email: manter a confirmação de e-mail ligada e a senha mínima em 8. Sem as Redirect URLs acima, os links de confirmação e de recuperação de senha não voltam para o app.

## Observações
- Se o app passar a guardar arquivos no Storage, o cliente deve removê-los pela API de Storage antes de chamar `excluir_minha_conta()` (o banco bloqueia DELETE direto em `storage.objects`).
- Novas migrações: coloque em `supabase/migrations/` e aplique com `supabase db push` ou pelo SQL Editor.
