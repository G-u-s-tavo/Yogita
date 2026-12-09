---
name: yogita-conteudo
description: Regras para editar conteúdo e textos do Yogita (catálogo de ásanas, técnicas, copy). Use ao adicionar ou corrigir posturas, fichas, textos de interface ou imagens.
---
# Conteúdo do Yogita

1. **Fonte da verdade:** `content-src/Yoga-e-Eu-Arquivo-Mestre.md`. Rode `npm run ingest` depois de mudar; o CI falha se `public/content` não estiver atualizado.
2. **Nunca invente conteúdo de yoga.** As fichas vêm de `content-src/Pesquisa-de-Asanas.pdf` (texto em `.txt`, conversão em `fichas.json`). Campo sem fonte fica vazio e a interface avisa. Sem ficha na pesquisa, `status: ficha_pendente` e a postura fica fora das sugestões.
3. **Nível:** `base` | `intermediaria` | `avancada` | `requer_instrucao`. Inversões (exceto Viparita Karani) e equilíbrios sobre os braços são sempre `requer_instrucao`. Mudanças de nível passam por revisão de profissional qualificado.
4. **Tom:** acolhedor, sem cobrança. Proibido: sequência de dias, “você falhou”, “meta perdida”, contadores punitivos. O teste `content.test.ts` e o E2E checam isso.
5. **Chakras, kundalini e correspondências energéticas:** sempre como leitura simbólica e contemplativa, nunca como efeito fisiológico comprovado.
6. **Imagens:** só CC0, domínio público, CC BY, CC BY-SA, com manifesto completo (`npm run check:images`). Sem imagem aceitável, usa-se a ilustração estilizada.
7. **Acessibilidade:** toda imagem tem alt; contraste AA (`npm run contrast`); nada depende só de cor ou de movimento.
