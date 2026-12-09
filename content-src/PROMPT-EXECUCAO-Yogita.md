# PROMPT DE EXECUÇÃO — YOGITA (v2)

> Cole este documento inteiro como instrução inicial para o agente construtor. Descreve o produto completo, em uma única entrega. **Todas as decisões já foram tomadas** (seção 17 as lista): o agente não deve pedir nada ao autor do projeto. Onde algo faltar, decide, registra em `docs/DECISOES.md` e segue.

---

## 0. Papel e modo de trabalho

Você é um engenheiro full-stack e designer de produto sênior. Construa o **Yogita** do início ao fim, como um produto coerente, em uma única entrega completa. A ordem interna de construção é sua; o resultado deve conter todos os módulos, funcionando e integrados.

Regras:
1. Antes de codar, produza em `docs/` um **plano técnico curto** (arquitetura, esquema do banco, rotas, design tokens) e siga-o.
2. Mantenha uma lista de tarefas e termine com a checagem dos **critérios de aceite** (seção 16).
3. Nenhuma pergunta ao autor. Decida, registre a decisão e o motivo em `docs/DECISOES.md`, e continue.
4. **Nunca invente conteúdo de yoga.** Todo conteúdo vem dos arquivos de entrada (seção 8) ou de fontes públicas verificáveis, sempre com `fontes` registradas. Se não conseguir verificar, deixe o campo vazio e sinalize no painel de diagnóstico.
5. **Nunca baixe, copie ou use mídia sem licença verificável** (seção 8.3).
6. Se não tiver acesso à web no ambiente de construção, **não pare**: entregue com os fallbacks e os scripts que completam a curadoria depois (seção 8.3).

## 1. Propósito (o porquê — guia as decisões pequenas)

O Yogita existe para tornar a yoga uma parte mais presente e significativa da vida cotidiana, de forma **acessível, organizada e convidativa**. Reúne em um só ambiente: organizar sessões e rotinas, aprender o que se pratica (técnica, filosofia, tradições) e acompanhar a própria jornada.

Acima de tudo é um **espaço acolhedor**. A pessoa deve sentir que a yoga tem lugar na sua vida, **independentemente de experiência ou rotina**, e ser convidada a voltar à prática **não por obrigação ou cobrança**, mas porque encontrou algo que lhe faz bem. É uma ponte entre o interesse inicial e uma relação duradoura com a yoga.

### Princípios derivados
- **Sem cobrança.** Proibido: sequência de dias seguidos (streaks), metas "perdidas", contadores vermelhos, notificações culpabilizantes, linguagem de falha. Dias sem prática não aparecem como lacuna. Mensagens de retorno são convites ("quando quiser, há uma prática curta aqui").
- **Qualquer nível.** Todo caminho começa pelas versões acessíveis. Posturas avançadas existem como **material de estudo**, nunca como meta, ranking ou desbloqueio.
- **Compreender, não só praticar.** Cada prática liga-se a significado, contexto e cuidados.
- **Simbolismo honesto.** Chakras e correspondências energéticas são **leituras simbólicas e contemplativas**, nunca efeito fisiológico comprovado.
- **Não é aconselhamento médico.** Aviso claro e discreto no onboarding e nas fichas avançadas; orientar a procurar profissional diante de lesão, condição médica ou dor.

## 2. Escopo — o produto completo

| # | Área | Função |
|---|------|--------|
| 0 | **Apresentação institucional** | Página pública de contexto antes de entrar. Sempre acessível. |
| 1 | **Conta** | Cadastro, login, sessão persistente, recuperação de senha, perfil, preferências, exportar/importar dados. |
| 2 | **Home / Dia** | Dashboard, calendário, progresso gentil, sessões recentes, sugestão adaptativa, check-in, meditação em destaque. |
| 3 | **Estúdio de práticas** | Construir e planejar sessões e sequências; calendário semanal; projetos pessoais; intensidade, duração, objetivos; histórico. |
| 4 | **Jardim de ásanas** | Biblioteca pesquisável: famílias, significados, execução, adaptações, cuidados, card com imagem por postura. |
| 5 | **Respirar e meditar** | Pranayama, técnicas meditativas, cronômetros, guias, sessões com visual animado. |
| 6 | **Conhecimento** | História, tradições, textos, filosofia, cosmologia, religiosidade, práticas, vida cotidiana. |
| 7 | **Jornada** | Check-ins, registros, cronologia, evolução de objetivos, frequência, análise longitudinal **descritiva**. |

### Não-objetivos e anti-objetivos
- Sem rede social, ranking, feed público, conquistas competitivas ou gamificação de pressão.
- Sem diagnóstico, prescrição terapêutica ou promessa de cura.
- Sem venda ou compartilhamento de dados; sem anúncios; sem rastreadores de terceiros.
- Anti-objetivo: funcionar tecnicamente mas fazer a pessoa se sentir cobrada, medida ou inadequada.

## 3. Stack e arquitetura

- **Front-end:** Vite + React + TypeScript, **HashRouter** (compatível com GitHub Pages), CSS com variáveis (design tokens), sem biblioteca de UI pesada. Animações: CSS e Web Animations API.
- **Hospedagem:** GitHub Pages via GitHub Actions (build + deploy), `base` do Vite igual ao nome do repositório.
- **Backend:** Supabase (Auth + Postgres + Storage). Cliente usa só a chave **anon**; segurança por **Row Level Security** em toda tabela de usuário.
- **Local:** IndexedDB via Dexie como **fonte de verdade imediata** (offline-first). Service Worker para cache do app e do conteúdo estático.
- **Conteúdo estático:** catálogo de ásanas, técnicas, conhecimento e glossário como JSON versionado em `/content`, carregado sob demanda e indexado no cliente (MiniSearch). Só dados do usuário vão ao Supabase.

### Fluxo de dados
```
Interface (React)
   │  escreve primeiro
   ▼
IndexedDB (Dexie)  ──fila de sincronização──►  Supabase (Auth + Postgres + Storage)
   ▲                                              │
   └──────────── retorno / reconciliação ◄────────┘
```
- Toda escrita grava no IndexedDB com `updated_at`, `client_id` e `deleted_at` (exclusão lógica).
- A fila envia alterações quando houver rede e sessão válida, com retentativa exponencial.
- Reconciliação: **último a escrever vence por registro** (`updated_at`), exceto check-ins e sessões concluídas, que são **append-only**. Conflitos relevantes vão para o log de debug.
- Offline funciona para: ver catálogo e conhecimento, cronômetros, meditação, check-in, registrar sessão. Sincroniza depois.
- Indicador discreto de estado ("salvo neste aparelho" / "sincronizado"), sem alarmismo.

## 4. Conta e autenticação

- Cadastro e login por **e-mail e senha** (Supabase Auth); sessão persistente; encerrar sessão; excluir conta (com exportação oferecida antes e confirmação).
- Cadastro exige declaração de **18 anos ou mais** e aceite da política de privacidade.
- **Recuperação de senha com PKCE:** configure `flowType: 'pkce'`. O link do e-mail deve voltar com `?code=` na **query string** (não em `#`), pois o fragmento conflita com o HashRouter. Trate a troca do código **antes de montar o roteador** e depois navegue para `#/redefinir-senha`. Configure e documente as Redirect URLs no Supabase.
- **E-mail transacional:** configurar **SMTP próprio** (provedor com plano gratuito) e documentar; o SMTP padrão do Supabase não é adequado à produção.
- **Perfil e preferências:** nome de exibição, avatar opcional (Storage), fuso, idioma, tema (claro/escuro/automático), reduzir movimento, tamanho de texto, intensidade e duração preferidas, objetivos, áreas de atenção/lesões a evitar, lembretes (opt-in, tom acolhedor).
- **Fluxo de entrada:** primeira visita → Apresentação → "Entrar" ou "Criar conta" → app. Usuário autenticado vai direto ao app, **sem ser forçado** a rever a apresentação, que permanece em `#/sobre`. **Visitante sem conta** pode ler Conhecimento e Jardim de ásanas; Estúdio, Jornada e sincronização exigem conta.
- **Onboarding** pós-cadastro: no máximo 3 passos, todos pulláveis (experiência com yoga, o que busca, tempo típico).
- **Keep-alive:** tarefa agendada no GitHub Actions faz uma consulta leve semanal ao Supabase (projetos gratuitos podem ser pausados por inatividade; confira a política vigente). O app continua funcional offline mesmo se o projeto estiver pausado.

## 5. Modelo de dados (Supabase / Postgres)

Todas as tabelas com `id uuid pk`, `user_id uuid references auth.users`, `created_at`, `updated_at`, `deleted_at`. **RLS ativado** com políticas `user_id = auth.uid()` para select/insert/update/delete. Sem exceções. Migrações em `supabase/migrations/`, com teste automatizado provando que um usuário não lê dados de outro.

- `profiles` — nome, avatar_path, fuso, idioma, tema, onboarding (jsonb), preferências (jsonb).
- `goals` — título, descrição, tipo (físico/respiratório/meditativo/estudo/livre), status, datas. **Sem prazo punitivo.**
- `sessions` — planejadas ou realizadas: título, tipo, data_planejada, concluída_em, duração_min, intensidade (1–5), nota, `blocks` (jsonb: ordem de ásanas, técnicas respiratórias, meditações, com tempo e adaptação).
- `routines` — modelos reaproveitáveis de sessão/sequência (criados pela pessoa; **nenhuma rotina fixa vem pré-cadastrada**).
- `weekly_plan` — itens do calendário semanal.
- `projects` — projetos pessoais de estudo/prática com checklist.
- `checkins` — data/hora, energia (1–5), conforto corporal (1–5), humor (formas/palavras além do número), áreas de atenção, nota livre. **Append-only.**
- `journal_entries` — registros reflexivos, vinculáveis a sessão/ásana/conceito.
- `favorites` — `item_type`, `item_slug`.
- `user_files` — metadados de arquivos do Storage (bucket privado `user-files/{user_id}/…`).
- `sync_log` — eventos de sincronização para debug.

## 6. Backup portátil (exportar e importar)

- **Exportar:** gera `yogita-backup-AAAA-MM-DD.json` (e `.zip` com arquivos do Storage, se houver), com cabeçalho `app: "yogita"`, `schema_version`, `exported_at`, `user_id_hash`, contagens por tabela e **checksum**.
- **Importar:** valida versão e checksum, **migra versões antigas** e mostra **prévia** ("este arquivo tem 84 sessões, 31 check-ins, 12 registros; 9 itens ainda não estão neste aparelho").
- Modos: **mesclar** (padrão: adiciona o que falta; mantém o mais recente por `updated_at`) ou **substituir** (com confirmação explícita). Nunca apagar silenciosamente.
- Finalidade: **recuperar progresso perdido** e permitir ver a evolução anterior na Jornada. Testar com arquivos corrompidos, versões antigas e arquivos de outro usuário.
- Exportações parciais também (Jornada em CSV legível; só sessões).

## 7. Motor de recomendação adaptativa (baseado em regras, explicável)

Entrada: **intenção atual** (ex.: acordar, soltar o corpo, foco, acalmar, dormir), objetivos, histórico de sessões, preferências de intensidade e duração, **energia e conforto do dia**, favoritos.

Saída: **uma sessão recomendada** + **frase curta explicando por quê** ("Você disse que está com pouca energia e prefere sessões curtas; escolhi respiração suave e 3 posturas restaurativas").

Regras:
1. Energia ou conforto baixos → priorizar restaurativas, respiração suave e versões apoiadas; reduzir intensidade e duração.
2. Intenção sobrepõe histórico; histórico sobrepõe padrão; padrão nunca sobrepõe **segurança**.
3. **Filtros duros de segurança:** nunca sugerir automaticamente posturas com `nivel` = `avancada` ou `requer_instrucao`, inversões (exceto Viparita Karani apoiada), equilíbrios sobre os braços, pranayama vigoroso ou com retenção. Só aparecem se a pessoa as buscar no Jardim.
4. Respeitar áreas de atenção/lesões declaradas (excluir famílias marcadas).
5. Variar para não repetir a mesma sessão em dias seguidos; favorecer favoritos.
6. A pessoa pode **recusar, trocar ou ajustar** com um toque. Nunca é apresentada como obrigação.
7. **Sem dados suficientes:** o motor **monta na hora** uma sessão curta (de 5 a 15 min) combinando posturas `base` e `restaurativa` com respiração suave. Não há rotina fixa pré-definida.

Implementar como módulo puro e testável (`recommend(input) → {session, reason}`) com testes unitários por regra.

## 8. Conteúdo, catálogo e imagens

### 8.1 Fontes de entrada
Arquivos entregues junto a este prompt:
- `Yoga-e-Eu-Arquivo-Mestre-CORRIGIDO.md` — currículo-base (história, filosofia, caminhos, corpo sutil, mantras/mudras/bandhas, pranayama, catálogo consolidado, benefícios, meditação, rituais, cotidiano, plano de estudos).
- "Pesquisa de Ásanas — fichas técnicas e auditoria do catálogo" (PDF) — fichas das posturas (significado, família, descrição, ações, adaptações, simbolismo, notas de segurança, referências).
- `CORRECOES-E-AUDITORIA.md` — **errata a aplicar** nas fichas e regras de padronização. Tem prioridade sobre os PDFs onde houver conflito.

### 8.2 Ingestão (obrigatória, antes da UI)
Converter as fontes em JSON estruturado em `/content`:
- `asanas.json` — **164 posturas distintas** (lista do Arquivo Mestre corrigido): `slug`, `nome` (forma simplificada), `nome_iast` (só se a pesquisa trouxer), `nome_pt`, `aliases`, `familia`, `familias_secundarias`, `significado`, `descricao`, `acoes_regioes`, `adaptacoes`, `cuidados`, `simbolismo`, `nivel` (`base | intermediaria | avancada | requer_instrucao`), `restaurativa` (bool), `variantes` (apoiada, preparatória, com apoio…), `ver_tambem`, `nota_nomenclatura`, `fontes`, `imagem` (ver 8.3).
- `tecnicas.json` (pranayama e meditação, com `cuidado` e `oculta_por_padrao` para vigorosas/retenção), `conhecimento/*.json` (capítulos), `glossario.json`.
- Aplique **toda a errata** de `CORRECOES-E-AUDITORIA.md` (Partes B, C e D): consolidação 176 → 164, nomes padronizados, desambiguações, mesclas de variantes, grafia dos chakras, esquema único de campos.
- **Eka Pada Koundinyasana I:** produza a ficha a partir de pelo menos duas fontes públicas confiáveis concordantes; marque `fonte: pesquisa_do_app`, `nivel: requer_instrucao`. Se não confirmar, mantenha a entrada com status `ficha_pendente` e a descrição mínima do catálogo.
- Gere `docs/AUDITORIA_CATALOGO.md` com contagens por família (devem somar 164), campos vazios e links de referência quebrados (testar cada URL; sinalizar os mortos).

### 8.3 Curadoria automática de imagens (sem envio de imagens pelo autor)
O autor **não fornece imagem alguma**. A plataforma escolhe, valida e credita as imagens sozinha.

**Pipeline** `scripts/curate-images.mjs` (reexecutável; roda localmente e em GitHub Action manual/semanal):
1. **Fontes permitidas, por ordem de prioridade:** Wikimedia Commons (API, `extmetadata` de licença), Openverse (filtrar `license=cc0,pdm,by,by-sa`; excluir `nc`/`nd`), Smithsonian Open Access (CC0), Met Museum Open Access (CC0), Wellcome Collection e Library of Congress (apenas itens marcados como domínio público, CC0 ou CC BY). **Não usar** Unsplash, Pexels, Pixabay nem Google/Bing Imagens: as licenças são próprias, não verificáveis em CC.
2. **Licenças aceitas:** nível 1 = **CC0 e domínio público**; nível 2 = **CC BY** e **CC BY-SA**, apenas se a licença estiver explícita no metadado e a atribuição puder ser exibida. **Rejeitar** qualquer licença desconhecida, ambígua, NC ou ND. Imagens CC BY-SA só podem sofrer **redimensionamento e corte simples** (sem recolorir ou sobrepor), e isso deve constar na atribuição.
3. **Consulta:** por postura, buscar pelo nome simplificado, IAST, nome em português, aliases e nomes em inglês; para Commons, priorizar a categoria correspondente. Para conteúdo de Conhecimento, preferir ilustrações históricas, manuscritos, esculturas e diagramas em domínio público.
4. **Validação visual obrigatória:** abra cada candidato e confirme (a) que a postura **corresponde à ficha** (forma correta, sem execução perigosa ou duvidosa), (b) uma pessoa ou uma ilustração clara, sem marcas, logos, texto sobreposto ou nudez, (c) **sem menores de idade**, (d) boa qualidade e enquadramento. Prefira **ilustrações e desenhos** a fotografias; fotografias com rosto identificável só entram se atenderem aos níveis de licença acima. Descarte na dúvida.
5. **Processamento:** baixar, **remover EXIF/GPS**, gerar WebP em 480 e 960 px de largura, ≤ 120 KB por arquivo, e **hospedar no próprio site** (`public/img/…`), nunca por link externo. Orçamento total ≤ 40 MB.
6. **Manifesto e créditos:** `content/images.manifest.json` com `slug`, `arquivo`, `fonte`, `url_origem`, `autor`, `licenca`, `url_licenca`, `data_verificacao`, `sha256`, `modificacoes`, `texto_atribuicao`. A página **`#/creditos`** é gerada a partir dele, e a atribuição aparece em legenda discreta na ficha da postura.
7. **Verificação contínua:** um teste de CI reprova o build se algum arquivo em `public/img` não estiver no manifesto ou se a licença do manifesto não estiver na lista aceita.
8. **Remoção rápida:** link "reportar imagem" na ficha e `docs/REMOCAO_DE_IMAGEM.md` com o procedimento (remover do manifesto, apagar o arquivo, publicar).
9. **Fallback garantido:** se nenhuma imagem passar na validação (ou sem acesso à web), usar a **ilustração SVG botânico-editorial gerada** (silhueta de figura por família + elementos de folha/recorte, numeração e nome sânscrito em tipografia grande). **Nenhum card fica sem visual.** Entregar ao menos o gerador paramétrico completo e uma figura-modelo por família.
10. **Sem acesso à web na construção:** entregar o app com os fallbacks, o script pronto e o workflow de GitHub Action `curate-images.yml` (acionamento manual) que abre um pull request com as imagens e o manifesto.

### 8.4 Notas culturais (referências editoriais)
A plataforma escolhe e redige "notas culturais" curtas e acolhedoras (no estilo de nota lateral de revista) ligadas a capítulos de Conhecimento. Regras: só **fatos amplamente documentados e verificados** em fonte pública, registrados com URL; **paráfrase**, no máximo 40 palavras, sem citações literais, letras de música ou trechos de obras; sem afirmações médicas; se não for possível verificar, **omitir**. O componente existe sempre; fica oculto onde não houver nota.

## 9. Direção visual

**Estilo: Nature-zine / botânico editorial.** Recortes, folhas prensadas, anotações, textura de papel, composição de revista. Referências do autor: zine "NATURE" (colagem verde e rosa, texturas, serifa itálica), zine "ZINE" (tipografia grande, bordas serrilhadas, rosa e marrom) e apps MindMate/medicação (cartões arredondados, hierarquia clara, gradientes suaves).

**Hierarquia entre referências:** a camada **editorial/zine governa o caráter** (cabeçalhos, capas de seção, apresentação, cards de ásana, Conhecimento, meditação). A camada de **app limpo governa a densidade funcional** (formulários, calendário, tabelas, Estúdio, Jornada): cartões arredondados, muito espaço, textura **sutil**, nunca sobre texto de leitura.

### Paleta (decisão final)
- **Primária (≈60%):** Papel de herbário `#E9E5D5` · Verde floresta `#263D2D` · Folha jovem `#A8C96A` · Flor de malva `#D8A9D2` · Argila rosada `#E9B8A3` · Água mineral `#A9D8D0`.
- **Secundária (≈30%, suporte):** Linho claro `#F4F1E6` (superfícies elevadas) · Sálvia `#7F9C73` · Musgo profundo `#3F5A44` · Terra de sombra `#8A6A4F` · Malva profundo `#8E5F8A`.
- **Terciária (≈10%, ênfase):** Papoula `#D9573B` (destaques raros) · Ocre-mel `#E0A93B` (realces, marca-texto) · Nanquim `#1B2620` (texto de maior contraste e sobreposição tipográfica).

Tudo como **tokens CSS** (`--paper`, `--forest`…), com variante **escura** (fundo floresta/nanquim, papel como texto). **Validar contraste WCAG AA por script** para todos os pares texto/fundo; ajustar o tom do token (não o design) quando reprovar. Acentos claros nunca como texto de corpo sobre papel. Gradientes suaves entre folha, água e malva reservados à meditação.

### Tipografia (decisão final; fontes livres, auto-hospedadas, licença OFL)
- **Títulos:** Fraunces (variável, com itálico), grande escala.
- **Subtítulos:** Fraunces itálico.
- **Texto corrido:** Newsreader (serifa de leitura confortável).
- **Rótulos pequenos em CAIXA ALTA** com espaçamento e **numeração**: DM Sans / DM Mono.
- **Recursos editoriais:** numeração de capítulos e práticas ("nº 01"), notas laterais, palavras destacadas por cor ou sobreposição (marca-texto, sublinhado orgânico).
- Anotações "à mão" só decorativas, nunca portando informação essencial.

### Textura e recorte
Papel sutil via SVG/CSS (ruído leve, sem imagens pesadas); bordas de recorte irregulares via `clip-path`/SVG mask; folhas prensadas como ilustrações SVG reutilizáveis geradas por você (sem material de terceiros).

## 10. Movimento e animação

Imersivas e orgânicas, **sempre respeitando `prefers-reduced-motion`** (versão estática equivalente) e a preferência própria "reduzir movimento".
- Transições entre telas: deslocamento de camadas (paralaxe leve) e expansão de cartão para tela cheia.
- **Círculo respiratório:** forma orgânica (blob/folha) que **expande na inspiração e contrai na expiração**, sincronizada com o padrão da técnica (inspira / retém / expira / retém, tempos configuráveis). Háptico leve e áudio suave **opt-in**. Retenções prolongadas nunca por padrão.
- **Meditação:** mudanças **lentas** de cor (folha → água → malva), com opção de fundo quase estático.
- **Áudio (sinos e ambiente):** gerado por **síntese Web Audio**, sem arquivos de terceiros.
- Inspirações: Headspace e meditação guiada da Netflix. Desempenho: animar só `transform` e `opacity`; pausar quando a aba está oculta; 60 fps em celulares modestos.

## 11. Estrutura de telas e comportamento

**Navegação:** celular = barra inferior (Hoje, Estúdio, Jardim, Respirar, Jornada) + menu (Conhecimento, Perfil); tablet = barra lateral recolhível; notebook = barra lateral fixa com painel de contexto à direita. Cada breakpoint tem **layout próprio** (mínimos: 360, 768 e 1280 px).

- **Hoje:** saudação gentil; check-in rápido; **sugestão do dia** com motivo; meditação em destaque; sessões recentes; calendário da semana; progresso **descritivo** ("você praticou 4 dias neste mês"), sem metas vermelhas.
- **Estúdio:** montar sessão adicionando/arrastando blocos (ásanas, respiração, meditação, repouso) com tempo e adaptação; salvar como rotina; planejar no calendário semanal; projetos pessoais; filtros por intensidade, duração e objetivo; histórico com reabertura e duplicação. **Modo "praticar agora":** tela limpa que conduz bloco a bloco, com cronômetro e card da postura, pausa a qualquer momento.
- **Jardim de ásanas:** busca (nome, IAST, português, aliases, significado; ignora diacríticos), filtros por família, nível, restaurativa/apoiada e foco; cards com imagem; ficha completa com abas **Significado · Execução · Adaptações · Cuidados · Simbolismo · Variantes · Fontes**; selo de nível; aviso nas avançadas; favoritar; "adicionar ao Estúdio".
- **Respirar e meditar:** biblioteca de pranayama (técnicas vigorosas/retenção **ocultas por padrão** atrás de aviso e confirmação) e meditações (respiração, mantra/japa, trataka, yoga nidra, caminhada, antar mouna); cronômetro livre; sessões guiadas com visual animado.
- **Conhecimento:** capítulos navegáveis (história, tradições, textos, filosofia, caminhos e estilos, corpo sutil, mantras/mudras, vida cotidiana), leitura confortável, índice lateral, marcação opcional de lidos, busca, glossário sânscrito com pronúncia textual, "ligar a uma prática".
- **Jornada:** cronologia de práticas e check-ins; evolução dos objetivos; frequência semanal/mensal; relações **descritivas** apresentadas como observação, **nunca como causa**; entradas reflexivas; filtros por período; exportação.
- **Apresentação (`#/sobre`):** página editorial longa, sem login: propósito, as áreas, a filosofia de "sem cobrança", tratamento dos dados, convite à entrada. CTA "Entrar / Criar conta".
- Páginas legais: `#/privacidade`, `#/creditos`.

## 12. Acessibilidade (WCAG 2.2 AA)

Navegação completa por teclado e foco visível; HTML semântico e landmarks; `aria` correto; contraste verificado por script; alvos de toque ≥ 44 px; texto redimensionável até 200% sem quebra; `prefers-reduced-motion` e `prefers-color-scheme`; alternativa textual a toda imagem informativa; o círculo respiratório sempre acompanhado de **instrução textual**; nada transmitido só por cor; testar com leitor de tela nos fluxos principais.

## 13. Segurança e privacidade

- RLS em todas as tabelas e testes. Só a chave **anon** no cliente; **nunca** a `service_role`. Segredos em GitHub Secrets; `.env.example` documentado.
- Validação no cliente **e** no banco (constraints). Sanitizar todo texto livre renderizado.
- CSP por `<meta>` (limitação: GitHub Pages não permite cabeçalhos; documentar que `frame-ancestors` não é aplicável); sem scripts de terceiros; fontes e ativos auto-hospedados.
- Senhas só via Supabase Auth; limite de tentativas; mensagens de erro neutras.
- **Dados de saúde são sensíveis:** coletar o mínimo, explicar o porquê, permitir **exportar e excluir tudo**. Política de privacidade em linguagem simples (LGPD: base legal, direitos do titular, exclusão).
- Dados locais: avisar que o IndexedDB fica no aparelho; opção "limpar dados locais ao sair".

## 14. Desempenho

JS inicial ≤ ~200 KB gz na primeira rota; divisão por rota; catálogo e conhecimento sob demanda; imagens `loading="lazy"` e dentro do orçamento de 8.3; fontes variáveis subconjuntadas com `font-display: swap`; Lighthouse ≥ 90 em Desempenho, Acessibilidade, Boas práticas e SEO (celular simulado); Service Worker com stale-while-revalidate para conteúdo e rede-primeiro para dados do usuário.

## 15. Protocolo de debug e qualidade

- **Logger** com níveis, desligado em produção por padrão; **painel de diagnóstico** oculto (`#/diagnostico`): estado de auth, fila de sincronização, últimas operações, conflitos, versão do esquema local/remoto, tamanho do IndexedDB, erros recentes, pendências de conteúdo (campos vazios, links quebrados, imagens em fallback, `ficha_pendente`). Sem dados pessoais nos logs; "copiar relatório" anonimizado.
- **Error Boundary** por rota com tela acolhedora de recuperação.
- **Testes:** unitários (recomendador, migração de backup, reconciliação de sync, ingestão de conteúdo); integração (auth, criar/concluir sessão, exportar → apagar → importar); **E2E** com Playwright nos três tamanhos; **RLS** no banco; contraste e `axe`.
- **CI (GitHub Actions):** lint, typecheck, testes, verificação do manifesto de imagens, build, auditoria de dependências; deploy só se tudo passar.
- `docs/QA.md` com checklist manual (offline → online, troca de dispositivo, backup corrompido, sessão expirada, senha esquecida).

## 16. Critérios de aceite

1. Visitante vê a apresentação, explora Conhecimento e Jardim, cria conta, entra e **não é obrigado a rever a apresentação** depois.
2. Login persiste; recuperação de senha funciona de ponta a ponta com PKCE e HashRouter; excluir conta apaga banco e Storage.
3. Dados de um usuário **não** são acessíveis por outro (teste de RLS passa).
4. Funciona offline (catálogo, cronômetros, check-in, registrar sessão) e sincroniza sem perda ou duplicação.
5. Exportar → apagar tudo → importar restaura o progresso, com prévia correta; arquivo corrompido ou de versão antiga é tratado sem quebrar.
6. As **164 posturas** aparecem pesquisáveis, com família, significado, execução, adaptações, cuidados e card com visual (imagem livre verificada ou fallback SVG); contagens por família somam 164; **nenhuma** recomendação automática contém postura avançada, retenção ou respiração vigorosa.
7. Toda imagem em `public/img` está no manifesto com licença aceita; `#/creditos` lista todas; o teste de CI passa.
8. A recomendação devolve sessão **com motivo explicado** e pode ser trocada em um toque; testes das regras passam; sem dados, monta sessão curta na hora.
9. Em nenhuma tela existe streak, contagem de "falhas" ou linguagem de cobrança.
10. Layouts próprios verificados em 360, 768 e 1280 px; AA e contraste verificados; `prefers-reduced-motion` honrado.
11. Lighthouse ≥ 90 nas quatro categorias; CI verde; deploy no GitHub Pages funcionando.
12. `docs/` contém: plano técnico, DECISOES.md, AUDITORIA_CATALOGO.md, QA.md, REMOCAO_DE_IMAGEM.md, guia do Supabase (migrações, Auth redirect URLs, SMTP, bucket, RLS) e guia de deploy.

## 17. Decisões já tomadas (não perguntar ao autor)

1. Imagens: curadoria automática de fontes livres, com fallback SVG (seção 8.3). Nenhum envio do autor.
2. Não existe rotina padrão de 20 minutos; o motor monta sessão curta na hora quando faltam dados.
3. Paleta secundária e terciária e tipografia: as da seção 9.
4. Notas culturais: escolhidas e verificadas pela plataforma, ou omitidas (seção 8.4).
5. Visitante sem conta lê Conhecimento e Jardim.
6. Catálogo consolidado em 164 posturas; Koundinya I produzido a partir de fontes públicas.
7. Idade mínima 18 anos; SMTP próprio; keep-alive semanal; PKCE com HashRouter.
8. Conflitos de nomes e traduções resolvidos conforme `CORRECOES-E-AUDITORIA.md`.
9. Qualquer lacuna nova: decidir, registrar em `docs/DECISOES.md` e seguir.

---
*Fim do prompt.*
