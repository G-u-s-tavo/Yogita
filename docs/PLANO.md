# Plano de implementação e status

| Etapa | Entrega | Status |
|---|---|---|
| 1 | Ingestão do Arquivo Mestre e da Pesquisa de Ásanas → 164 posturas (163 com ficha completa), 14 capítulos, 112 termos, 25 técnicas, auditoria | Feito |
| 2 | Tokens, contraste AA (36 pares claro/escuro), layouts 360/768/1280 | Feito |
| 3 | Banco local, fila, reconciliação, backup com checksum e migração de versões | Feito + testes |
| 4 | Recomendador com regras R1 a R7 e filtros de segurança | Feito + testes |
| 5 | Telas: Sobre, Entrar, Redefinir, Hoje, Estúdio, Jardim, Ficha, Respirar, Conhecimento, Jornada, Perfil, Privacidade, Créditos, Diagnóstico, Onboarding | Feito |
| 6 | Migrações Supabase com RLS, permissões, bucket privado, exclusão de conta, keep-alive | **Aplicadas** no projeto Yogita; RLS testada no banco real |
| 7 | CI/CD, keep-alive, curadoria de imagens | Escrito; não executado aqui |
| 8 | QA: 31 unitários, 33 E2E em 3 larguras, axe, build | Verde localmente |
| 9 | `git push` e URLs de redirecionamento do Auth | **Pendente (depende do seu login)**, ver DEPLOY.md e SUPABASE.md |
