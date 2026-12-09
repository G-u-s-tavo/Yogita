# Decisões

## Arquitetura (ADRs curtos)
- **ADR-01 Site estático + Supabase.** GitHub Pages hospeda; Supabase cuida de Auth, dados e arquivos. Sem servidor próprio. Consequência: só a chave anon vai ao cliente; toda proteção está em RLS.
- **ADR-02 Local primeiro.** Toda escrita vai ao IndexedDB e a uma fila; `sync.ts` envia com retentativa exponencial e puxa mudanças. O app funciona offline e sem conta.
- **ADR-03 Reconciliação por registro** (`merge.ts`): o último a escrever vence por `updated_at`. Check-ins são append-only e sessões concluídas imutáveis; conflitos viram linha em `sync_log`, visível no Diagnóstico. Exclusão é lógica (`deleted_at`).
- **ADR-04 HashRouter + PKCE.** O link de e-mail volta com `?code=`; `tratarRetornoDeAuth` troca o código antes de montar o roteador e então navega por hash.
- **ADR-05 Conteúdo em JSON gerado.** `scripts/ingest-content.mjs` converte o Arquivo Mestre; o CI exige que o resultado esteja versionado. Os JSON carregam sob demanda e entram no cache do Service Worker.
- **ADR-06 Recomendador determinístico e explicável** (`recommend.ts`): regras R1 a R7, sem IA externa. Filtros de segurança são duros e testados em todas as combinações.
- **ADR-07 Ilustração gerada em SVG** como padrão para as 164 posturas; imagens livres entram só via curadoria com manifesto.

## Decisões editoriais (precisam de revisão de quem conduz o projeto)
- **D-01 Pesquisa de ásanas integrada.** O PDF “Pesquisa de Ásanas: fichas técnicas e auditoria do catálogo” (88 páginas, 176 fichas) virou `content-src/fichas.json` (`scripts/parse-pesquisa.py`) e entra no catálogo pelo `ingest`. Resultado: 163 das 164 posturas com ficha completa (IAST, etimologia, descrição, ações e regiões, adaptações, simbolismo e fontes da seção). O `CORRECOES-E-AUDITORIA.md` citado no prompt original continua sem ter sido enviado.
- **D-02 Eka Pada Koundinyasana I** é a única sem ficha na pesquisa; fica `ficha_pendente` e fora das sugestões automáticas.
- **D-03 Encaixes das fichas extras (12):** versões “com apoio”, “restaurativa” e “preparatória” ficam dentro da postura-base; Kumbhakasana e Galavasana entram como apelido de Phalakasana e Eka Pada Galavasana; “Parivṛtta Mārīcyāsana” entra como variação de Marichyasana III (decisão minha, revisar). Grafias Candrāsana e Aśva Sañcālanāsana foram reconciliadas com o catálogo. A duplicata de Parivrtta Parsvakonasana usa a ficha da seção em pé.
- **D-04 Níveis** (base 65, intermediária 58, avançada 10, com instrução 31) atribuídos por regra conservadora minha e ajustados pelas notas de segurança da pesquisa (Samakonasana subiu para avançada; Mandukasana, Supta Virasana e Supta Vajrasana saíram do nível base). Só `base` entra em sugestões automáticas. Revisar com profissional qualificado.
- **D-05 Áreas de atenção** (pescoço, ombros e punhos, lombar, joelhos, quadris, pressão ou tontura) mapeiam para famílias excluídas das sugestões. É filtro cauteloso, não orientação médica.
- **D-06 Sem conta:** com Supabase configurado, Estúdio e Jornada pedem conta (como na especificação); Jardim, Conhecimento, Respirar e a apresentação ficam abertos. Sem Supabase, tudo funciona localmente.
- **D-07 Ritmos de respiração** (ex.: 4-0-6-0) são parâmetros ajustáveis de interface, não prescrição. Kapalabhati, Bhastrika e Kumbhaka ficam ocultos por padrão, atrás de aviso.
- **D-08 Reordenar blocos** por botões subir/descer (acessível por teclado) em vez de arrastar.
