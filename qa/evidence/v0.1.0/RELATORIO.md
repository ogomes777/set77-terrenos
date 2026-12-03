# Relatório de QA — TERRENOS v0.1.0 (base local)

**Data:** 03/12/2026 · **Executor:** Claude Code (sessão em nuvem) · **Commit medido:** `6062149` (código; este relatório e as evidências entram no commit seguinte, sem mudar código) · **Escopo:** base local demonstrável. Estudo conceitual: geometria, lotes, situações e casas são fictícios.
**Regra (qa/ACEITE.md):** PASS só com evidência executada nesta sessão; o resto fica FAIL ou PENDING. Build e typecheck não substituem a inspeção visual.

## Condições
- Máquina: Intel Xeon @ 2,10 GHz × 4 vCPU, 15,7 GB, Linux (container em nuvem). Node 22.
- Navegador: Chromium headless (Playwright 1.63) com **WebGL por software (SwiftShader), sem GPU**. Servidor de produção local (`next start`), cache quente, sem limitação de rede.
- Desktop: 1440×900, deviceScaleFactor 2. Celular: iPhone 13 (390×844, DSF 3) nas capturas; Pixel 7 no E2E.
- Capturas e vídeo com `?q=balanced` (perfil fixo, para comparar versões). A seção de ciclos roda **sem** `?q` (qualidade adaptativa ligada).
- **Os tempos de quadro abaixo medem renderização por software e não representam GPU real.** Servem só para comparar versões nas mesmas condições. Desempenho em aparelho real: PENDING.

## Comandos executados (resultado real)
| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS (sem erros) |
| `npm test` (Vitest) | PASS — 24/24 em 5 arquivos |
| `npm run build` | PASS — 188 páginas estáticas |
| `npm run test:e2e` (Playwright: desktop 1440×900 + Pixel 7) | PASS — 20/20 (3,0 min), no mesmo build das evidências |
| `npm run qa:evidence` | PASS — saída 0, 36 arquivos, nenhuma seção com erro, rodada completa (sem recaptura parcial) às 22:02 UTC |

## Gates (ACEITE)
| Gate | Status | Evidência / motivo |
|---|---|---|
| G0 Referências | PASS (parcial declarado) | LOGBOOK: vídeos amostrados por intervalo (V01, V03–V05, V08, V09, V12–V16); V02, V06, V07, V10, V11 e o áudio integral **não** auditados. Benchmarks: só estado HTTP verificado; nenhum alterado. |
| G1 Direção | PASS para estudo; aprovação do diretor criativo PENDING | Capturas desktop/celular desta pasta; hipótese visual no LOGBOOK. |
| G2 Fatia | PASS | `jornada-ida-e-volta.webm` (percurso real, ida e reverso, conferido por quadros); E2E: lista → ficha com mesmo ID; interesse leva o ID e o cenário. |
| G3 Spatial | PASS | E2E: explorar (seleção no 3D pelo ID projetado, ESC, rolagem restaurada), tour (ambientes, setas, ESC, retorno ao mesmo ponto), sem WebGL (mapa 2D pelo mesmo ID). |
| G4 Dados | PENDING | Não há estoque nem canal de contato reais. O modo live recusa iniciar sem fonte oficial. |
| G5 Qualidade | PARCIAL | Console, métricas e capturas abaixo; desempenho só em renderização por software. Falta aparelho real e leitor de tela real. |
| G6 Release | PENDING | Sem pedido de deploy; nada foi publicado. Pendências no fim. |

## Casos funcionais (ACEITE)
| # | Caso | Status | Como foi verificado |
|---|---|---|---|
| 1 | Selecionar lote por mouse, toque e lista; mesmo ID e ficha | PASS (toque no canvas 3D: PENDING) | E2E: clique no 3D (explorar) → ficha `e01-d02`; lista → ficha + URL `?lote=`; toque na lista no Pixel 7. Toque direto no canvas não automatizado. |
| 2 | Filtro sem resultado, limpar, recuperar | PASS | E2E + captura `estado-lista-filtro-vazio.jpg` |
| 3 | Link direto válido/inexistente/retirado | PASS | E2E (jornada e páginas estáticas) |
| 4 | Explorar, orbitar, selecionar, sair; câmera não disputa rolagem | PASS (arrasto de órbita: PENDING) | E2E: estado `explore` → `cinematic`, seleção no 3D, rolagem restaurada (±4 px). O arrasto de órbita não foi automatizado. |
| 5 | Subir/descer rápido e inverter; sem tela vazia, pin preso ou salto | PASS | E2E: 6 saltos com inversão; maior passo entre quadros < 0,05 do progresso; converge ao topo; cena ativa coerente; rolagem não fica travada; houve desenho. Vídeo de ida e volta. |
| 6 | Mostrar construção e remover; polígono e status intactos | PASS | E2E: crescimento 0 ↔ 1 no runtime; mesmo lote em foco; ficha estática com a mesma situação. |
| 7 | Falha ao carregar o 3D: poster e seleção continuam | PASS (perda de contexto WebGL: PENDING) | E2E `?nowebgl` → mapa 2D seleciona pelo mesmo ID; captura `fallback-sem-webgl-masterplan.jpg`. A perda de contexto é tratada no código, sem teste automatizado. |
| 8 | Sem JS: conteúdo editorial e contatos | PASS (contato: N/A) | E2E sem JavaScript: texto completo, mapa SVG com links, ficha estática; capturas `fallback-sem-javascript-*`. Nenhum contato configurado (decisão: sem número próprio). |
| 9 | Formulário inválido/erro/retry/sucesso idempotente; demo nunca diz enviado | PASS (erro/retry de rede: PENDING) | E2E: erros com foco no 1º campo inválido; “Preparado localmente — nada foi enviado”. Unit: idempotência. Sem adaptador de rede não há erro/retry real. |
| 10 | Atualização concorrente → 409 | PENDING | Sem API/estoque nesta base. |
| 11 | Operador sem permissão; público não lê interessados | PENDING | Sem painel/API. |
| 12 | PDF da ficha | PENDING | Não implementado. |
| 13 | 360×800, 390×844, 768×1024, 1440×900, 1920×1080 sem overflow | PASS | E2E nos 5 tamanhos × 5 pontos da jornada, com emulação de aparelho móvel abaixo de 900 px (confere `innerWidth` e `scrollWidth`); E2E de encaixe do texto de cada cena em 390×664; capturas 1440 (DSF 2) e iPhone 13. |
| 14 | Teclado, leitor de tela básico, reduced-motion, sem áudio | PARCIAL | Reduced-motion: E2E. Teclado: ESC no explorar e no tour, setas no tour (E2E); foco preso e retorno de foco nos diálogos por revisão de código, sem teste automatizado. Sem áudio (não existe áudio). Leitor de tela real: PENDING. |

## Métricas (`metrics.json`) contra as metas de `PERFORMANCE_E_ACESSIBILIDADE.md`
| Indicador | Meta | Medido nesta versão | Status |
|---|---|---|---|
| JS inicial (gzip, sem o 3D sob demanda) | ≤ 250 KB | 221 KB (221.041 B; 11 scripts da página inicial, gzip calculado sobre os arquivos do build) | PASS |
| Chunk 3D sob demanda | — | 644 KB (166 KB gzip), importado só depois da hidratação | informativo |
| Cena inicial transferida sob demanda | ≤ 8 MB | 3D procedural: nenhum modelo nem textura é baixado; todo `/_next/static` (todas as rotas, fontes incluídas, sem compressão) soma 1,56 MB | PASS por inventário (transferência de rede não medida) |
| Draw calls na vista principal | ≤ 150 | máximo entre as 10 cenas: 75 no desktop e 88 no celular (por cena: 33–88); ~305–308 mil triângulos | PASS |
| DPR no perfil balanced | 1–1,5 | 1,5 em DSF 2 (desktop) e DSF 3 (celular): o teto do perfil | PASS |
| Qualidade adaptativa | ajuste por tempo de quadro | sem `?q`: balanced no 1º ciclo e static do 2º em diante, DPR 1 (SwiftShader é lento) | PASS (reage); calibragem em GPU real PENDING |
| Acúmulo em 3 ciclos de ida e volta | sem acúmulo | geometrias 75 → 88 → 88 → 88; texturas 10; programas 15; heap 21,2 → 17,4 → 17,6 → 17,7 MB (após `gc()`) | PASS |
| LCP | ≤ 2,5 s em aparelho/rede definidos | laboratório: 88 ms no desktop e 80 ms no celular emulado; o elemento de LCP é o título da primeira cena (LCP = FCP) | PASS em laboratório; aparelho/rede definidos PENDING |
| CLS | ≤ 0,1 | laboratório, durante toda a rolagem da jornada: 0,0004 no desktop e 0,0001 no celular | PASS em laboratório |
| INP | ≤ 200 ms | não medido (é métrica de campo) | PENDING |
| Render 60 fps desejados, piso de 30 | balanced em aparelho intermediário real | SwiftShader: mediana de 1.067 ms por quadro no desktop DSF 2, 283 ms no celular, 450 ms no vídeo 1280×720. Não representa GPU | PENDING |
| Poster do hero | ≤ 350 KB celular / 600 KB desktop | não há imagem de poster: sem 3D, o fundo é CSS e o mapa é SVG | N/A |
| Long tasks, perda de WebGL, aba em 2º plano | registrar | não medidos nesta rodada (a perda de contexto tem tratamento no código) | PENDING |

**Console** (todas as seções): 9 avisos, 0 erros, 0 `pageerror`. Só dois textos distintos, ambos do driver por software: `KHR_parallel_shader_compile extension not supported` e `GPU stall due to ReadPixels` (este causado pela captura de tela). O aviso `toNonIndexed()`, que vinha do nosso código, foi removido nesta rodada.

**Três problemas reais que estas medições acharam e que foram corrigidos antes desta captura:**
1. **LCP de 4,3 s** (laboratório, desktop): todo texto de cena começava invisível e só aparecia depois da hidratação, e a montagem do 3D atrasava esse quadro. Agora o texto da primeira cena aparece na primeira pintura.
2. **CLS de 0,034** como efeito da correção acima: a troca de fonte mudava a quebra do título. As fontes passaram a ter preload e fonte reserva com métricas ajustadas (`next/font/local`).
3. **Captura sem WebGL tirada no meio da revelação do texto** (problema do script, não da página): a espera foi ajustada e o resultado foi conferido em 2,5 s.


## Inspeção visual (capturas desta pasta)
Todas as imagens desta pasta foram abertas e olhadas nesta rodada: as do desktop, celular e estados em folhas de contato, e os fallbacks e alguns estados em tamanho real. O vídeo foi conferido por `jornada-quadros.jpg` (um quadro a cada 10 s).
- **Desktop 1440 (01–08):** cada cena desenha a geografia e o texto esperados; o texto não passa sob o cabeçalho; os POIs do cotidiano ficam fora do campo do texto; a casa cresce dentro do lote com contorno âmbar; o corte e o interior mostram a planta; o formulário da conversa traz o lote D-02 e o cenário.
- **Celular 390 (01–08):** os textos cabem; os grupos de lazer ficam em 2 colunas; os filtros de área só aparecem na lista; a imaginação cabe com os botões alcançáveis. Em `08-conversar` o título do formulário aparece sob o cabeçalho opaco: é a posição de rolagem da captura (a conversa fica em fluxo normal), não um corte de layout.
- **Estados:** a ficha B-07 aparece como Reservado (fictício), “Valor não definido”, com o mesmo ID; a lista e o filtro vazio mostram “Limpar filtros”; o explorar mostra a barra de saída e a dica de teclado; o tour mostra as 4 paradas com contador; o modo noite funciona; o formulário mostra erros por campo; o interesse preparado diz “Nada foi enviado”, com o WhatsApp desabilitado e o aviso de que interesse não é reserva.
- **Fallbacks:** sem WebGL, o mapa 2D fica legível, com aviso e legenda; sem JS, todo o texto e as vertentes aparecem; a ficha estática traz formulário e “Construção possível”.
- **Vídeo:** ida de 0:00 a 1:10 (território → chegada → cotidiano → masterplan → escolher → imaginar → conversar) e volta de 1:20 a 2:20 (entrar → imaginar → escolher → masterplan → cotidiano → chegada → território), sem tela vazia nem salto visível nos quadros amostrados.


## Fidelidade às referências
- **Intencional:** uma geografia única e conceitual (serra ao norte, vale ao sul, sol baixo de oeste-sudoeste) em vez de copiar cenários dos vídeos; paleta própria papel/tinta/mineral/âmbar (não a cor do Instagram); texto editorial grande sobre a cena com campo de contraste local; nenhuma interface de Instagram ou WhatsApp copiada; WhatsApp desabilitado sem número próprio.
- **Falta resolver:** blockout procedural, não render final; chão e lotes planos demais de perto; árvores low-poly genéricas; pavilhões e casas sem materiais e esquadrias reais; céu e serra estilizados; sem água animada, pessoas, carros ou mobiliário urbano detalhado; o masterplan legível, mas com cara de maquete.
- **Transições:** o vídeo cobre começo, meio, fim e reverso de cada transição na mesma viewport (1280×720). `jornada-quadros.jpg` traz quadros tirados do vídeo em intervalos fixos, como índice; não substitui assistir ao movimento. Não há capturas paradas marcadas por transição.

## Pendências materiais
1. Polígono/topografia e orientação solar reais (ou decisão formal de território conceitual).
2. Masterplan oficial e regras de construção com fonte.
3. Plantas/modelos das 3 casas, ou aprovação das volumetrias conceituais.
4. Estoque oficial com revisão e responsável; nome público, marca, domínio, número comercial e política de privacidade.
5. Medição em celular intermediário real (GPU) e teste com leitor de tela.
6. Casos 10–12 (API/estoque, permissões, PDF) fora desta base.
