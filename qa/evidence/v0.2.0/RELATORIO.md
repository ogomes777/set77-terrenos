# Relatório de QA — TERRENOS v0.2.0 (quatro vertentes)

**Data:** 04/12/2026 · **Executor:** Claude Code (sessão em nuvem) · **Código medido:** `5453170`. Os testes E2E foram corrigidos em `9e81b50`, sem mudar `src`. Este relatório e as evidências entram no commit seguinte, sem mudar código. · **Escopo:** devolutiva consolidada sobre a v0.1.0. Quatro vertentes navegáveis com dados demonstrativos. Todo terreno, situação, casa, galpão, setor e medida é fictício ou hipótese de estudo.
**Regra (qa/ACEITE.md):** PASS só com evidência executada nesta sessão; o resto fica FAIL ou PENDING. Build, typecheck e testes não substituem a inspeção visual, e cada imagem desta pasta foi aberta. Esta entrega não é aprovação estética, conclusão do escopo nem aceite final.

## Condições
- Máquina: Intel Xeon @ 2,10 GHz × 4 vCPU, 15,7 GB, Linux (container em nuvem). Node 22.
- Navegador: Chromium headless (Playwright 1.63) com **WebGL por software (SwiftShader), sem GPU**. Servidor de produção local (`next start`), cache quente, sem limitação de rede.
- Desktop 1440×900 (DSF 1). Celular 390×844 (DSF 2, toque, emulação móvel). Vídeo gravado em 1280×720 e entregue em 960×540. Na v0.1.0 o desktop usava DSF 2; por isso as contagens de quadro não se comparam diretamente.
- Capturas e vídeo com `?q=balanced` (perfil fixo). Os ciclos rodam sem `?q` (qualidade adaptativa).
- **O vídeo sai em velocidade 2×.** Em SwiftShader, cada passo de rolagem leva cerca de 1 s para desenhar; em tempo real, o percurso de ida e volta passaria de 4 minutos. A montagem do 3D foi cortada do início do vídeo e aparece medida em `readyMs`.
- **Tempos de quadro e de montagem medem renderização por software e não representam GPU real.** Servem só para comparar versões nas mesmas condições.

### Como estas evidências foram feitas
1. **Rodada completa** das quatro vertentes, todas as seções, no build de `a763b5b` (`npm run qa:journeys`, 08:26–10:10 UTC, saída 0, nenhuma seção com erro).
2. **Revisão:** cada imagem foi aberta (seção 2). Dois problemas apareceram:
   - **No script:** o quadro “fim” do corte caía no trecho em que a cobertura volta a fechar. Isso aconteceu na natureza, no industrial e nas grandes áreas.
   - **No texto:** o resumo do interesse dizia “no Fazenda 01” e “no Serra 01”.
3. **Correções:** o script e a concordância foram corrigidos (`74c3abc`, `5453170`), e o build foi refeito.
4. **Recapturas parciais no build de `5453170`**, registradas em `metrics.json` (`partialRecapture`):
   - transições da natureza, do industrial e das grandes áreas;
   - estados da natureza e das grandes áreas, por causa do resumo do interesse;
   - JS inicial das quatro.
5. **O que mudou entre `a763b5b` e `5453170`:**
   - o ponto de captura do fim do corte (script de QA);
   - a concordância “na/no” no resumo do interesse, no título do mapa da ficha estática e na lista do estudo;
   - um campo `feminine` nos dois estudos demonstrativos de nome feminino.

   Nada disso muda câmera, cena, layout, fallback ou desempenho. As capturas desktop e celular, o vídeo, o sem WebGL e os ciclos da rodada completa valem para `5453170`.

## Comandos executados (resultado real)
| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS (sem erros), em `5453170` |
| `npm test` (Vitest) | PASS: 34/34 em 6 arquivos, em `5453170` |
| `npm run build` | PASS: 203 páginas estáticas, em `5453170` |
| `npm run test:e2e` (Playwright: desktop 1440×900 + Pixel 7) | PASS: 61/61 (15,3 min), em `9e81b50`, com o mesmo `src` de `5453170` (só os testes mudaram). A primeira rodada completa, em `5453170`, deu 54/61. Seis testes de encaixe em notebook mediam a cena errada, por erro do helper e não do layout. O explorar da natureza passou da espera de 15 s em SwiftShader. Ver LOGBOOK, problema 13. |
| `npm run qa:journeys` (rodada completa) | PASS: saída 0, quatro vertentes, 47 arquivos por vertente, nenhuma seção com erro, console sem mensagens, em `a763b5b` |
| `ONLY=nature,industrial,estates PARTS=transitions npm run qa:journeys` | PASS: saída 0, em `5453170` |
| `ONLY=nature,estates PARTS=states npm run qa:journeys` | PASS: saída 0, em `5453170` |
| `PARTS=bundle npm run qa:journeys` | PASS: saída 0, em `5453170` |

Os comandos de captura rodaram com `EVIDENCE_VERSION=../tmp/v0.2.0`. A pasta foi movida para `qa/evidence/v0.2.0` depois de revisada.

## Onde está cada evidência
Uma pasta por vertente: `1-condominio/`, `2-natureza/`, `3-industrial/`, `4-grandes-areas/`. Os nomes se repetem em todas:

| Evidência pedida | Arquivos |
|---|---|
| Capturas desktop e celular | `desktop-NN-<cena>.jpg`, `celular-NN-<cena>.jpg` (meio de cada cena) |
| Vídeo do percurso completo, avanço e retorno | `percurso-ida-e-volta.mp4` (roda do mouse real, ida e volta) e `percurso-quadros.jpg` (24 quadros do vídeo inteiro) |
| Seleção da área | `estado-1-selecao-ficha.jpg` (link direto) e `sem-webgl-*-3-ficha.jpg` (toque no mapa 2D) |
| Revelação da implantação | `transicao-implantacao-1-inicio / 2-meio / 3-fim / 4-reverso-inicio.jpg` e `estado-3-construcao-revelada.jpg` |
| Troca de cenário | `estado-2-troca-de-cenario.jpg` |
| Exploração e retorno | `estado-4-explorar.jpg`, `estado-5-voltou-do-explorar.jpg` |
| Tour | `estado-6-tour-1..4.jpg` |
| Atendimento com contexto | `estado-7-atendimento.jpg`, `estado-8-atendimento-preparado-nada-enviado.jpg` |
| Sem WebGL | `sem-webgl-desktop-1/2/3`, `sem-webgl-celular-1/2/3` (abertura com pôster, mapa 2D, ficha) |
| Início, meio e fim das transições de maior impacto | `transicao-<nome>-1..4.jpg`: implantação, corte para o interior e uma própria da vertente (`masterplan-revela-lotes`, `paisagem-para-horizonte`, `perimetro-se-desenha`, `territorio-desce-aos-limites`) |
| Métricas | `metrics.json` (por vertente: desktop, celular, transições, estados, fallback, ciclos, JS inicial, vídeo; console e erros) |

## Métricas (`metrics.json`) contra `PERFORMANCE_E_ACESSIBILIDADE.md`
| Vertente | Montagem 3D desktop / celular | Draw calls máx. desktop / celular | Triângulos máx. | DPR desktop / celular | Quadro p50 / p95 desktop | Quadro p50 / p95 celular |
|---|---|---|---|---|---|---|
| Condomínio | 6,0 s / 3,6 s | 80 / 91 | 309 mil | 1 / 1,5 | 567 / 700 ms | 317 / 450 ms |
| Natureza | 6,8 s / 5,0 s | 40 / 37 | 772 mil | 1 / 1,5 | 700 / 950 ms | 383 / 517 ms |
| Industrial | 4,1 s / 5,6 s | 49 / 50 | 377 mil | 1 / 1,5 | 733 / 900 ms | 367 / 517 ms |
| Grandes áreas | 6,8 s / 5,0 s | 40 / 38 | 584 mil | 1 / 1,5 | 733 / 967 ms | 400 / 567 ms |

**Draw calls por cena (desktop / celular):**
- Condomínio: território 80/80 · chegada 62/41 · cotidiano 63/41 · masterplan 80/79 · escolher 57/47 · imaginar 35/35 · entrar 33/34 · conversar 66/91.
- Natureza: paisagem 22/22 · horizonte 15/16 · acesso 19/19 · terrenos 19/17 · relevo 18/16 · implantação 32/32 · varanda 25/25 · conversar 40/37.
- Industrial: contexto 27/27 · acesso 27/27 · frente 25/22 · perímetro 26/25 · implantação 44/42 · circulação 48/47 · visão geral 43/43 · conversar 49/50.
- Grandes áreas: território 21/21 · limites 20/19 · setores 21/21 · acesso 23/22 · implantação 36/36 · arquitetura 28/28 · entorno 37/37 · conversar 40/38.

| Indicador | Meta | Medido nesta versão | v0.1.0 | Status |
|---|---|---|---|---|
| JS inicial (gzip, sem o 3D sob demanda) | ≤ 250 KB | 234 KB (234.193 B, 11 scripts, igual nas quatro páginas) | 221 KB (221.041 B) | PASS (+13 KB: núcleo das vertentes de terreno) |
| Draw calls na vista principal | ≤ 150 | máximo 91 (conversa do condomínio, celular); terrenos 37–50 | 75 / 88 | PASS |
| DPR no perfil balanced | 1–1,5 | 1 no desktop (DSF 1) e 1,5 no celular (DSF 2) | 1,5 / 1,5 | PASS |
| Qualidade adaptativa | ajuste por tempo de quadro | sem `?q`: balanced no 1º ciclo e static do 2º em diante, nas quatro | igual | PASS (reage); calibragem em GPU real PENDING |
| Acúmulo em 3 ciclos de ida e volta (após `gc()`) | sem acúmulo | Geometrias, texturas e programas sobem só na troca balanced → static do 1º para o 2º ciclo e depois ficam fixos: 94/10/16 no condomínio, 47/6/19 na natureza, 58/7/22 no industrial e 49/7/21 nas grandes áreas. Heap do 2º ao 4º ciclo: 17,8 → 18,1 MB; 19,9 → 20,3; 24,2 → 24,6; 30,2 → 30,5 MB. | 88 geometrias; 17,4 → 17,7 MB | PASS: recursos de GPU fixos. O heap sobe 0,1–0,2 MB por ciclo e pede uma medição longa (PENDING) |
| Erros e console | nenhum | 0 erros de página e 0 mensagens de console em todas as seções | 0 | PASS |
| Vídeo volta ao topo | — | `endProgress` 0,005 / 0,008 / 0,007 / 0,007 | — | PASS |
| LCP, CLS, INP | ≤ 2,5 s · ≤ 0,1 · ≤ 200 ms | não medidos nesta rodada (o script de vertentes não coleta Web Vitals) | LCP 88 ms, CLS 0,0004 em laboratório | PENDING |

## 1. Funcionalidade
### Por vertente (critérios de `qa/ACEITE.md`, “Evidência por vertente”)
| # | Critério | Condomínio | Natureza | Industrial | Grandes áreas | Como foi verificado |
|---|---|---|---|---|---|---|
| 1 | Capturas desktop e celular no meio de cada cena | PASS | PASS | PASS | PASS | 8 cenas × 2 composições por vertente, abertas e conferidas (seção 2) |
| 2 | Vídeo com rolagem real, ida e volta | PASS (150 s em 2×) | PASS (167 s) | PASS (186 s) | PASS (181 s) | roda do mouse, 110 passos por sentido; `endProgress` final 0,005 / 0,008 / 0,007 / 0,007; folha de 24 quadros conferida e quadros extraídos onde a folha sugeria problema |
| 3 | Seleção da área: link direto e toque no mapa 2D, mesmo ID na ficha, na URL e no 3D | PASS (`e01-d02`) | PASS (`sr1-t2`) | PASS (`pl1-a4`) | PASS (`fz1-p2`) | `states.selection` (ficha = foco no 3D = ID pedido); `fallback.*.sheet` no desktop e no celular; E2E |
| 4 | Revelação da implantação: início, meio, fim e reverso | PASS | PASS | PASS | PASS | `transicao-implantacao-1..4`; o reverso começa limpo, sem a sombra da construção pronta |
| 5 | Troca de cenário | PASS (térrea → dois pavimentos) | PASS (chalé → casa de fazenda) | PASS (galpão logístico → galpão com administrativo) | PASS (mansão → casa de fazenda) | `states.scenarioSwitch` (de → para, com a URL `?cenario=`); todas as áreas destacadas têm mais de um cenário compatível |
| 6 | Explorar e voltar ao mesmo ponto | PASS (0 px) | PASS (0 px) | PASS (0 px) | PASS (0 px) | `states.exploreReturnScrollDeltaPx`; E2E (< 4 px) |
| 7 | Atendimento com contexto; demo diz que nada foi enviado | PASS | PASS | PASS | PASS | `states.inquiry.summary`: vertente, estudo, área com código e ID, área em m² ou ha, cenário e link de retomada; `estado-8-*`: “Nada foi enviado” |
| 8 | Sem WebGL: pôster da vertente, mapa 2D em fluxo e ficha pelo mesmo ID, desktop e celular | PASS | PASS | PASS | PASS | `sem-webgl-*`; `fallback.*` (ficha certa e transbordo horizontal 0) |
| 9 | Duas transições além da implantação (uma própria e o corte), com início, meio e fim | PASS (`masterplan-revela-lotes`) | PASS (`paisagem-para-horizonte`) | PASS (`perimetro-se-desenha`) | PASS (`territorio-desce-aos-limites`) | `transicao-*`; o corte termina com a cobertura aberta |
| 10 | Métricas com condições declaradas | PASS | PASS | PASS | PASS | `metrics.json` e a tabela de métricas acima |

Industrial e grandes áreas não passam por quadra nem lote em nenhum passo: a E2E “carrega o mundo da vertente, sem quadra/lote e sem erros” confere isso, e as capturas mostram áreas e propriedades com o substantivo próprio.

### Casos funcionais gerais (ACEITE 1–14), nesta versão
Resultado da suíte E2E completa: PASS, 61/61. Os casos são os do condomínio, ampliados às vertentes de terreno onde fazem sentido.

| # | Caso | Status | Como foi verificado |
|---|---|---|---|
| 1 | Selecionar por mouse, toque e lista; mesmo ID e ficha | PASS (toque direto no canvas 3D: PENDING) | Condomínio: lista → ficha e `?lote=`; toque na lista no Pixel 7. Terrenos: chips → mesmo ID no 3D, na URL e no destaque. Sem WebGL: toque no mapa 2D abre a ficha do mesmo ID nas 4 vertentes, desktop e celular. O toque direto no canvas não foi automatizado. |
| 2 | Filtro sem resultado, limpar, recuperar | PASS (condomínio) · N/A (terrenos) | E2E no condomínio. As vertentes de terreno têm 3 a 5 áreas e nenhum filtro. |
| 3 | Link direto válido, inexistente e retirado | PASS | E2E: o condomínio cobre os três casos; os terrenos cobrem o válido (`?terreno=`) e o inexistente. Páginas estáticas de ficha em todas, com o segmento da vertente na URL (`/lotes/` só no condomínio; nas outras vertentes esse caminho responde 404). Os terrenos não têm situação “retirado”, porque não têm estoque. |
| 4 | Explorar, orbitar, selecionar, sair; câmera não disputa rolagem | PASS (arrasto de órbita: PENDING) | E2E nas 4 vertentes: entra e sai do explorar e volta ao mesmo ponto da rolagem. Capturas `estado-4/5` com a diferença em px em `metrics.json`. O arrasto de órbita não foi automatizado. |
| 5 | Subir e descer rápido, inverter; sem tela vazia, pino preso ou salto | PASS (condomínio na E2E; vídeo nas 4) | E2E de saltos com inversão no condomínio. Nas 4 vertentes, o vídeo de ida e volta foi feito com roda do mouse real e termina no topo. |
| 6 | Mostrar construção e remover; polígono e situação intactos | PASS | E2E nas 4 vertentes: crescimento 0 ↔ 1 com o mesmo lote ou área em foco. Revelação e reverso em `transicao-implantacao-*`. |
| 7 | Falha ao carregar o 3D: pôster e seleção continuam | PASS (perda de contexto WebGL: PENDING) | E2E `?nowebgl` nas 4 vertentes, com pôster próprio de cada uma, mapa 2D e ficha pelo mesmo ID (`sem-webgl-*`). A perda de contexto é tratada no código, sem teste automatizado. |
| 8 | Sem JS: conteúdo editorial e contatos | PASS (contato: N/A) | E2E sem JavaScript no condomínio e nas páginas estáticas de estudo e ficha das 3 vertentes de terreno. Não há contato configurado. |
| 9 | Formulário inválido, erro, retry, sucesso idempotente; demo nunca diz enviado | PASS (erro e retry de rede: PENDING) | E2E: no condomínio, validação com foco no primeiro campo inválido; nos terrenos, contexto completo (vertente, estudo, área com ID, cenário, link de retomada). Em todos, “nada foi enviado”. Unitário: idempotência. Sem adaptador de rede, não há erro nem retry real. |
| 10 | Atualização concorrente → 409 | PENDING | Não há API nem estoque nesta base. |
| 11 | Operador sem permissão; público não lê interessados | PENDING | Não há painel nem API. |
| 12 | PDF da ficha | PENDING | Não implementado. |
| 13 | 360×800, 390×844, 768×1024, 1440×900, 1920×1080 sem overflow | PASS | E2E nos 5 tamanhos (condomínio), com emulação móvel abaixo de 900 px. Terrenos: sem rolagem horizontal em 390×664 nas 3 vertentes. Texto de cada cena acima do selo em 390×664 (4 vertentes) e, novo nesta versão, em 1280×650 e 1366×768 (4 vertentes). Capturas 1440×900 e 390×844 de todas as cenas. |
| 14 | Teclado, leitor de tela básico, reduced-motion, sem áudio | PARCIAL | Reduced-motion: E2E. Teclado: ESC no explorar e no tour, setas no tour (E2E). Não existe áudio. Leitor de tela real: PENDING. |

## 2. Qualidade visual
**Como foi inspecionado:** todas as imagens desta pasta foram abertas.
- Folhas de contato por grupo: desktop, celular, transições, estados e sem WebGL.
- Em tamanho real: as decisivas, ou seja, fim do corte, tour e etiquetas.
- O vídeo foi conferido por `percurso-quadros.jpg` (24 quadros do vídeo inteiro) e por quadros extraídos onde a folha sugeria problema.

Esta é a avaliação de quem construiu; a aprovação estética continua com o diretor criativo.

### Condomínio
- **Território → chegada → cotidiano:** a câmera desce da maquete à portaria e ao lazer. As etiquetas dos equipamentos ficam à direita do texto, também no vídeo em 1280×720.
- **Masterplan:** a revelação dos lotes por situação está legível. A legenda tem a contagem de lotes por situação, e o mapa 2D ocupa a coluna da direita só sem 3D.
- **Escolher → imaginar:** a casa cresce dentro do lote com contorno âmbar. Os três cenários trocam a volumetria sem trocar o lote.
- **Entrar:** o corte abre a cobertura sobre a planta e termina no estar, olhando a piscina e a serra. O reverso fecha a cobertura.
- **Celular:** o texto fica no alto e a cena na faixa de baixo; a construção não fica sob os cenários, que viram fichas.
- **Amenidades (14 cadastradas, todas como proposta demonstrativa):**
  - na chegada aparecem a portaria e a conveniência ao lado dela;
  - em `estado-4-explorar` aparecem as outras 12, com etiqueta: duas piscinas olímpicas e a infantil, playground, quadra society, de futsal, de vôlei e de beach tênis, espaço de festas, academia e as conveniências oeste e leste.

  No explorar, a etiqueta “Espaço de festas” fica parcialmente sob a bolinha da academia, porque os dois pontos estão a 46 m um do outro (pendência).
- **O que ainda se vê como estudo:** árvores low-poly, materiais lisos, maquete com cara de maquete de perto e uma luz só.

### Natureza e serras
- **Paisagem → horizonte:** a câmera sobe do vale e encara a serra em camadas. A transição própria (`paisagem-para-horizonte`) é contínua e o reverso é simétrico.
- **Acesso:** a estrada de terra sobe a encosta até o terreno. O traçado é rotulado como ilustrativo.
- **Terrenos e relevo:** cinco terrenos na encosta, com nome flutuando. As curvas de nível a cada 2 m vêm rotuladas como conceituais.
- **Implantação:** platô, arame e volume do chalé ou da casa de fazenda. As duas tipologias trocam no mesmo platô.
- **Varanda:** o corte pausa na planta com a cobertura aberta e termina descendo sobre a varanda, de frente para o vale. O tour entra no estar. Não há rua nem quadra de condomínio em nenhuma cena.
- **O que ainda se vê como estudo:** as matas de longe leem como pontos espalhados; o pasto é uniforme.

### Áreas industriais
- **Contexto → acesso → frente:** planície, rodovia, trevo e núcleo urbano genérico ao fundo. A rota de acesso sai da rodovia e chega ao portão. A testada mostra frente e área com os números do estudo e o rótulo de medidas ilustrativas.
- **Perímetro:** é a transição própria (`perimetro-se-desenha`). O polígono cresce do centro e o nome fica legível no chão (“A2 · Frente Central · 11,01 ha”). As etiquetas das outras áreas aparecem só onde não cobrem o texto.
- **Implantação:** contorno, arame e galpão com docas, pátio e estacionamento. Os três cenários (galpão logístico, galpão com administrativo, dois galpões modulares) trocam no mesmo platô.
- **Circulação e visão geral:** caminhões nas docas e carros no estacionamento, rotulados como fluxos ilustrativos. O corte abre a cobertura sobre as estantes, e o tour passa por fachada, docas, interior e pátio.
- **Hipóteses:** zoneamento, taxa de ocupação, infraestrutura e capacidade aparecem como hipóteses a validar, junto do cenário. Não há quadra nem lote.
- **O que ainda se vê como estudo:** a cobertura do galpão é lisa, os caminhões são caixas e o entorno agrícola se repete.

### Grandes áreas
- **Território → limites:** a câmera desce do território à propriedade, e o perímetro se desenha. É a transição própria (`territorio-desce-aos-limites`). A área aparece em hectares (“150,95 ha”) e o nome fica no chão (“P1 · Campo Alto”).
- **Setores:** sede, pasto, mata, lago, pomar e apoio aparecem no chão, com a legenda em hectares. O texto avisa que os usos são ilustrativos e que produtividade, recurso hídrico, licença, reserva legal e APP não são afirmados. Alqueire não é convertido.
- **Acesso:** a estrada interna atravessa a propriedade até o ponto de implantação, rotulada como traçado ilustrativo.
- **Implantação:** platô, arame e volume. Os três cenários (mansão contemporânea, casa de fazenda e sede organizada como fazenda) trocam no mesmo ponto. O reverso começa limpo, sem a sombra da casa pronta (problema 10 do LOGBOOK, corrigido nesta versão).
- **Arquitetura:** o corte abre a cobertura sobre a planta e termina no estar, olhando a piscina e a paisagem. O tour passa por fachada, planta, estar e varanda.
- **Entorno:** a câmera se afasta, e a casa fica pequena ao lado do lago.
- **Celular:** o texto fica no alto e a cena na faixa de baixo. Na implantação, o arame e o volume ficam na faixa livre, abaixo dos cenários.
- **O que ainda se vê como estudo:** a borda da mata é reta no limite da propriedade, as árvores são low-poly, o pasto é uniforme e a sede é uma caixa de vidro sem esquadrias.

### O que vale para as quatro
- **A cobertura fecha antes da conversa.** Nas quatro vertentes, o corte abre a cobertura, a mantém aberta e a fecha de novo no último trecho da cena, antes de “Conversar”. O quadro `transicao-corte-para-o-interior-3-fim` é o último com o corte aberto; na primeira rodada, ele caía no fechamento em três vertentes (ver “Como estas evidências foram feitas”).
- **Passagens baixas no vídeo:** em alguns trechos, a câmera passa rente a uma construção: o telhado do espaço de festas no condomínio, a varanda do chalé e a borda da piscina da sede. É o arco entre duas cenas, sem atravessar geometria.
- **Etiquetas no meio do movimento:** durante a passagem entre cenas, duas etiquetas de equipamentos podem se sobrepor por um instante (vídeo do condomínio, volta para “cotidiano”). Nas posições de repouso, isso não acontece, salvo o caso do explorar citado acima.
- **Sem WebGL no celular:** o aviso fixo (“Este navegador não oferece WebGL 2…”) cobre o pé do texto que rola por baixo até ser fechado no ×.
- **Atendimento enviado:** depois de “Preparar interesse”, o navegador rola até o fim da página. Nas grandes áreas, o topo do painel fica rente ao cabeçalho, mas todo o texto (“Nada foi enviado…”) continua legível.

## 3. Comparação com referências e benchmarks
**Base da comparação:** a leitura de movimento das etapas 1–2 (`docs/briefing/referencias/ANALISE_DE_MOVIMENTO_V0.2.md`):
- 16 vídeos amostrados a 1 qps, com oito transições vistas quadro a quadro;
- os cinco projetos SET77 no ar, rolados em 11 posições no desktop e no celular.

Os benchmarks não foram alterados e nenhuma marca, contato ou conteúdo deles foi importado. NutriStock continua **404** no endereço histórico; contra ele, só vale o que foi lido antes em documentação e código.

**O que da direção v0.2 entrou e onde ver:**

| Item da direção (fonte) | Estado | Onde ver |
|---|---|---|
| Revelação em quatro tempos, contorno → arame → volume → corte, sempre o mesmo objeto e com retorno simétrico (V15, Imobiliário) | Feito nas 4 vertentes | `transicao-implantacao-1..4`, `transicao-corte-para-o-interior-1..4` |
| Perímetro que cresce (V02) | Feito no industrial (perímetro) e nas grandes áreas (limites) | `3-industrial/transicao-perimetro-se-desenha-*`, `4-grandes-areas/transicao-territorio-desce-aos-limites-*` |
| Medida que conta (V02) | **Não feito**: a área aparece fixa no nome do chão, com o número do estudo | — |
| Rota de acesso desenhada da via à implantação (V02, V08) | Feito na natureza, no industrial e nas grandes áreas | `desktop-03-*` de cada uma |
| Nome do terreno no chão em vez de painel (V06, V08) | Feito nos terrenos livres | `desktop-04/05-*` |
| Câmera contínua ligada à rolagem, amortecida, sem corte seco | Feito | `percurso-ida-e-volta.mp4` |
| Isolar o terreno escolhido, com névoa e dessaturação do entorno antes do corte (V13) | **Não feito**. O destaque é o contorno âmbar e a etiqueta; o entorno não recua | — |
| Janelas acesas e entorno dessaturado nos planos próximos (Zephyr) | **Parcial**: o interior acende no corte e o condomínio tem preset de noite; não há dessaturação | `transicao-corte-para-o-interior-3-fim` |
| Pausa editorial em cartão uma vez na natureza (V16) | **Não feito** | — |
| Composição própria no celular (Solar) | **Parcial**: o celular tem câmera própria em retrato, cenários em fichas e etiquetas fora do texto. O texto fica no alto e a cena na faixa de baixo; o Solar põe o texto embaixo | `celular-*` |
| Aviso conceitual curto junto ao conteúdo (Solar) | Feito; os blocos de bastidor saíram | todas as capturas |

**Contra os benchmarks, em movimento:**
- **Solar** (o mais próximo do industrial). Lá a luz muda ao longo do filme (pôr do sol, noite), com cartões de foto sobre a cena e marcadores rotulados. Aqui a luz é um único preset de dia brando nas quatro vertentes, não há fotografia e os marcadores são mais simples. Galpão com docas, caminhões, texto à esquerda e aviso ilustrativo curto seguem a mesma lógica, sem copiar a cena.
- **Imobiliário.** A casa é fotorrealista e se decompõe em camadas numeradas (piso, esquadrias). Aqui a revelação tem quatro tempos e o corte mostra planta e interior, mas a arquitetura é procedural, de baixa poligonagem e sem esquadrias reais. A distância de acabamento é grande.
- **AURA, SimFly e Araras.** Um objeto condutor muda de escala e as transições são motivadas: nuvem = altitude, globo → mapa. Aqui o terreno é o objeto condutor do território ao interior, e a abertura desce do território ao lugar. Não há passagem por nuvem nem globo.

**Diferença honesta:** a lógica de percurso e de transição está próxima das referências. O acabamento (luz, materiais, vegetação, fotografia) está longe delas. Os benchmarks usam modelos e fotografia de produção; aqui tudo é geometria gerada em código, sem nenhum asset licenciado.

## 4. Limites do ambiente
- **Sem GPU:** WebGL por software (SwiftShader) num contêiner de 4 vCPU.
  - Tempos de quadro e de montagem não dizem nada sobre aparelho real.
  - Efeitos que dependem de GPU (sombras, antisserrilhado, sobreposição de transparências) podem diferir.
  - Desempenho em celular intermediário real: PENDING.
- **O vídeo sai em 2×**, e a montagem do 3D foi cortada do início. A rolagem foi feita com a roda do mouse em passos fixos, o que não reproduz a inércia de um dedo no celular.
- **Celular:** é emulação no Chromium (Pixel 7 no E2E; 390×844 com toque nas capturas). Safari/iOS e Android real não foram testados.
- **Leitor de tela real não foi usado.** A acessibilidade foi verificada por papéis ARIA nos testes, teclado e reduced-motion.
- **Vídeos de referência e capturas dos benchmarks** ficam fora do git (mídia de terceiros). Nesta sessão estavam só no scratchpad, que é temporário e some quando a sessão termina; os originais continuam no pacote do briefing.
- **Publicação:** o projeto na Vercel está ligado a esta branch, e cada push gera um deploy de produção. Os pushes desta sessão foram publicados assim, um por commit; nenhum deploy foi feito à mão. A pedido do usuário (04/12/2026), conferi https://set77-terrenos.vercel.app/: aponta para `68e511a`, estado READY. As quatro jornadas abrem com o 3D no desktop e no celular, sem erro de página. As fichas `/areas/`, `/propriedades/` e `/terrenos/` respondem 200, e `/empreendimentos/polo-01/lotes/pl1-a2` responde 404. Publicar não é aprovação estética nem aceite final.

## 5. Dependências de dados reais
Tudo abaixo continua **ausente** e por isso aparece nas páginas como estudo conceitual. Nenhum valor foi inventado.

| Dependência | Para quê | Estado nesta base |
|---|---|---|
| Polígonos, topografia e orientação solar reais, por vertente | relevo, implantação, sombra, vista | ausente: relevo e sol conceituais |
| Masterplan oficial e regras de construção (condomínio) | quadras, lotes, recuos, gabarito, amenidades | ausente: 180 lotes e 14 amenidades são demonstrativos |
| Plantas e modelos das tipologias | casa, chalé, casa de fazenda, galpões, mansão, sede | ausente: volumetrias conceituais |
| Zoneamento e infraestrutura (industrial) | uso permitido, acesso de carga, energia | ausente: hipóteses identificadas como conceituais |
| Área oficial, matrícula e unidade regional (grandes áreas) | limites, setores, conversão de alqueire | ausente: alqueire nunca é convertido; produtividade, água, licenças e capacidade não são inferidas |
| Estoque com revisão e responsável | situação, preço, disponibilidade | ausente: fora do condomínio aparece “Situação não informada · estudo sem estoque”. O modo `live` recusa iniciar (“Fonte oficial de dados não configurada (P2)”) |
| Canal comercial | WhatsApp, agenda, CRM | ausente: `whatsappNumber` e `schedulingUrl` nulos. O interesse diz “nada foi enviado” |
| API, permissões e concorrência | casos 10 e 11 do ACEITE (409, operador sem permissão) | não implementado (P2) |
| PDF da ficha | caso 12 do ACEITE | não implementado |
| Nome público, marca, domínio, política de privacidade | publicação | ausente |
| Fotografia ou drone licenciados | fallback, cartões editoriais, comparação com o Solar e o Imobiliário | ausente: o fallback usa pôsteres renderizados da própria cena |

## 6. Pendências
**Visual, independente de dados (pode avançar sem nada externo):**
1. Isolar o terreno escolhido antes do corte, com névoa e dessaturação do entorno (V13).
2. Medida que conta no perímetro (V02).
3. Pausa editorial em cartão na natureza (V16).
4. Luz dirigida que muda ao longo do percurso (fim de tarde ou noite na conversa), em vez de um preset único.
5. Árvores e matas com mais forma: hoje são low-poly, e a borda da mata setorial fica reta no limite da propriedade.
6. Esquadrias e materiais nas tipologias, para poder decompor a casa em camadas (Imobiliário).
7. Avaliar o texto embaixo no celular (Solar). Hoje o texto fica no alto e a cena embaixo, o que funciona, mas é outra composição.
8. No explorar do condomínio, a etiqueta “Espaço de festas” fica parcialmente sob a bolinha da academia (os pontos estão a 46 m). Falta um desvio de etiquetas próximas.
9. Etiquetas que se sobrepõem por um instante no meio da passagem entre cenas.
10. No celular sem WebGL, o aviso fixo cobre o pé do texto até ser fechado.

**Depende de terceiros ou de dados:** todas as linhas da seção 5, mais a medição em aparelho real com GPU e o teste com leitor de tela.

**Aprovação:** esta entrega não é aceite final, e a direção visual continua dependendo do diretor criativo (G1).
