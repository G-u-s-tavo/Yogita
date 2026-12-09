# QA e revisão

## Resultados (neste ambiente)
- Testes unitários: 31 passando (recomendador, reconciliação, backup, ingestão e fichas da pesquisa).
- E2E Playwright: 11 fluxos × 3 larguras (360, 768, 1280) = 33 passando, incluindo fichas com execução, adaptações, cuidados e versão apoiada, exportar → apagar → importar, arquivo corrompido, técnicas ocultas, ausência de linguagem de cobrança.
- Acessibilidade: axe (WCAG 2.2 AA) sem violações nas 9 telas principais; contraste validado por script; sem rolagem lateral; foco visível; alvos de 44 px; `prefers-reduced-motion` e opção própria.
- Segurança: `npm audit` sem vulnerabilidades; sem `dangerouslySetInnerHTML`/`eval`; CSP restritiva; só chave anon; mensagens de login neutras; limite de tentativas no cliente.
- Bundle: primeira tela ~180 KB gzip de JS.

## Não verificado aqui
- `excluir_minha_conta` e o cadastro/login reais (o ambiente de construção não alcança supabase.co). A RLS foi testada no banco real.
- Fluxo completo de e-mail (confirmação e recuperação), sincronização real entre dois aparelhos.
- Workflows do GitHub e a curadoria de imagens (sem rede liberada).
- Lighthouse e leitor de tela real (NVDA, VoiceOver).

## Achados da revisão de código
- Perfil: pode existir um perfil local (`id: local`) e outro com o id da conta após o login; o app lê o primeiro. Unificar na primeira sincronização.
- Sync: `ignoreDuplicates` em check-ins evita sobrescrita, mas conflitos não chegam ao Diagnóstico remoto.
- Sino e vibração usam APIs do navegador, sem arquivos de terceiros; testar em iOS.

## Revisão visual (design-critique) e de texto (humanizer)
- Corrigido: texto das fichas começava em minúscula e terminava com ponto duplo; abas cortadas no desktop (agora quebram linha); figura de Tadasana e Samasthiti com braços elevados (agora ao lado do corpo); figura de Savasana colidia com o nome; cabeçalho do celular quebrava em duas linhas.
- Textos da interface: removidos contrastes de efeito e frases que descrevem a própria página; “Sete áreas” corrigido para seis.
- Em aberto: as ilustrações são esquemas por família, não guia de execução; fotos livres dependem da curadoria no GitHub Actions.
