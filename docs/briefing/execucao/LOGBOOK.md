# Registro inicial
03/12/2026 — Pacote V1 criado a partir do briefing, 16 vídeos, imagem e contexto recuperado. Documentação representa arquitetura proposta, não implementação publicada.

## Template de continuidade
- Data / executor / versão:
- Requisito e fonte:
- Decisão e motivo:
- Arquivos alterados:
- Testes e evidências:
- Diferença visual restante:
- Pendências / próximo passo:

## Estado atual
Pacote e visualizador local entregues. Landing final, 3D autoral, disponibilidade, painel, API e integrações: não implementados neste pacote. (Atualização: a base local 0.1.0 foi implementada — ver a entrada de 03/12/2026 abaixo. A v0.2.0, com as quatro vertentes navegáveis e evidências por vertente em `qa/evidence/v0.2.0/`, está nas etapas 1–7 da devolutiva; a etapa 8 junta as quatro numa landing contínua; não é aceite final.) Áudio integral e todos os frames individuais: não auditados; originais preservados para revisão. Nome público e dados reais: pendentes.

---

## 03/12/2026 — Execução V1 da base local (Claude Code, sessão em nuvem) — versão 0.1.0
**Requisito e fonte:** `PROMPT_MESTRE.md` + `00_COMECE_AQUI.md`; ordem P0 → P1 de `execucao/BACKLOG.md`; aceite em `qa/ACEITE.md`.

### Inventário e referências (o que foi feito de fato)
- Repositório `ogomes777/set77-terrenos` estava vazio; nenhuma dependência, asset 3D, CRM, domínio ou deploy pré-existente.
- Pacote extraído íntegro (81 arquivos; o reenvio do mesmo pacote no meio da sessão foi conferido arquivo a arquivo: idêntico). Mídias originais e folhas de contato ficam fora do git (`.gitignore`), preservadas localmente.
- Vídeos: quadros AMOSTRADOS (ffmpeg) nos intervalos citados de V01, V03, V04, V05, V08, V09, V12, V13, V14, V15 e V16. **Não** amostrados nesta rodada: V02, V06, V07, V10, V11. Movimento contínuo e áudio integral **não** auditados — quadros são índices, não prova de movimento.
- Benchmarks: verificado apenas o estado HTTP. NutriStock (`/#creatina`) segue respondendo **Not Found**. Os demais não receberam nova inspeção visual nesta sessão; vale o registro de `referencias/PROJETOS_SET77.md`. Nenhum benchmark foi alterado.

### Hipótese visual adotada (curta)
Uma única geografia conceitual atravessada pela câmera: serra ao norte, vale aberto ao sul (chegada), sol baixo de oeste-sudoeste (fim de tarde), paleta papel/tinta/mineral/pedra/âmbar. Texto editorial em serifada grande sobre a cena com campo de contraste LOCAL (sem véu escuro universal). O mesmo lote vai do masterplan à casa e ao interior sem trocar de mundo.

### Decisões e motivos
- **Stack:** Next.js 16.5 (App Router, páginas estáticas), React 19.3, TypeScript 5.9, three.js 0.187 (WebGL2, import sob demanda), Vitest 5, Playwright 1.63. Fontes Instrument Serif e DM Sans locais (OFL). Nenhum serviço pago ou externo.
- **Fonte única de geometria:** `data/demo/estudo-01.json` gerado deterministicamente por `scripts/generate-masterplan.mjs` (semente 77). Mapa SVG, lista, ficha, 3D e contato leem o MESMO ID de lote (`e01-<quadra><nn>`). Coordenadas em metros (x leste, y norte; 3D: X=x, Y=altura, Z=-y).
- **Extensões de domínio** (sobre `arquitetura/domain.ts`): `publication` (publicado/retirado), `statusNote`, `frontageM/depthM`, `centroid/frontMid/frontDir` derivados do polígono, `buildingId`, `Amenity.group/footprint`, `InquiryInput.vertical` e `developmentId` nulo (interesse por vertente sem empreendimento).
- **Dados demo separados:** `src/adapters/demo/`; `getRepository()` recusa modo live sem fonte oficial. Preço sempre nulo → “Valor não definido — estudo conceitual”. Situações fictícias, rotuladas.
- **Estado:** store vanilla + `useSyncExternalStore`; frame contínuo fora do React. Máquina de estados `boot → ready → cinematic ⇄ explore/tour` com UM dono de câmera por estado (director | transition | orbit | tour). Entrar/sair do explorar captura e restaura pose, progresso e rolagem.
- **Diretor:** splines Catmull-Rom centrípetas (olho e alvo) por progresso; progresso amortecido (sem saltos em rolagem rápida); reduced-motion = cortes secos para a pose de repouso de cada cena; poses próprias em retrato; transições com ponto elevado para não atravessar volumes.
- **Texto da jornada:** com JS, o texto de cada cena fica fixo e troca por progresso (sem passar sob o cabeçalho e sincronizado à câmera); Tab num texto de outra cena leva a jornada até ela. Sem JS, fluxo normal com todo o texto visível.
- **Relevo:** conceitual, sem topografia. Platôs nivelados (terraplenagem conceitual) sob quadras, piscinas e pavilhões — sem eles um plano reto em terreno inclinado aparecia como triângulo.
- **Lotes no 3D:** uma malha mesclada + textura de estado por ID (situação com padrão, não só cor; seleção; hover; filtro). Contorno âmbar acompanha o lote em foco.
- **Casas:** 3 casas conceituais existentes (C-12, D-05, J-07) + prévia por cenário (térrea, dois pavimentos, pátio) dentro de envelope com recuos DEMONSTRATIVOS (6/2/4 m — não são regra urbanística). Crescimento por rolagem, corte da cobertura, tour com 4 paradas e retorno.
- **Interesse:** em demo nada é enviado (“Preparado localmente — nada foi enviado”), resumo copiável, idempotência por chave. WhatsApp desabilitado sem número próprio configurado; nenhum telefone/CRM de outro projeto SET77 foi reaproveitado. Interesse ≠ reserva, dito na interface.
- **Desempenho:** render sob demanda, DPR/qualidade adaptativos, árvores e postes instanciados, sombras estáticas atualizadas ao assentar, perda de contexto WebGL tratada (mapa e lista seguem), descarte de GPU ao desmontar.

### Testes e evidências
- `npm run typecheck` sem erros; `npm test` (Vitest: dados, filtros/busca, interesse, store, máquina, cenas, relevo) 24/24; `npm run build` com 188 páginas estáticas.
- E2E Playwright (`npm run test:e2e`, desktop 1440×900 + Pixel 7): 20/20 no build das evidências (código em `6062149`). `npm run qa:evidence` → `qa/evidence/v0.1.0/` (36 arquivos: capturas, vídeo de ida e volta, índice de quadros, `metrics.json`), sem erro de seção. Resultados, condições e PASS/FAIL/PENDING em `qa/evidence/v0.1.0/RELATORIO.md`.
- Números finais (laboratório, Chromium headless + SwiftShader, 4 vCPU): JS inicial 221 KB gzip; chunk 3D 166 KB gzip; até 75 draw calls por cena no desktop e 88 no celular; LCP 88/80 ms; CLS 0,0004/0,0001; 3 ciclos sem acúmulo (geometrias estáveis em 88, heap ~17,6 MB); console só com avisos do driver por software. Tempo de quadro em software não representa GPU: medição em aparelho real segue pendente.
- Console nas capturas: só avisos. O aviso `toNonIndexed()` vinha do nosso código (copa já sem índice) e foi removido; os demais são do driver por software (SwiftShader: `KHR_parallel_shader_compile`, `GPU stall due to ReadPixels`).
- Rodada final de evidências: (a) uma recaptura falhou inteira porque um `next-server` antigo ocupava a porta 3077 e o novo não subiu; todas as seções estouraram o tempo esperando o 3D. O script passou a conferir, antes de abrir o navegador, se o servidor responde e se todos os chunks da página inicial existem. (b) A captura sem WebGL saía no meio da revelação do texto (sem `?qa` não há progresso para conferir; esperava 600 ms, a revelação leva até ~1 s). Confirmado em 2,5 s que o fallback fica plenamente legível; a espera passou a 1,5 s. (c) A ficha estática repetia que os recuos são demonstrativos; agora mostra as medidas e a nota vinda dos dados. (d) As evidências passaram a registrar draw calls e triângulos por cena e LCP/CLS de laboratório.
- **Bug real encontrado pela nova medição de LCP e corrigido:** com JS, todo texto de cena começava em opacidade 0 até o efeito pós-hidratação marcar a cena ativa. A hidratação acontecia cedo (~0,25 s), mas a montagem do 3D ocupava a thread principal logo em seguida e o título só era pintado em ~4,3 s (desktop) e ~3,7 s (celular emulado), em laboratório com SwiftShader. Agora o texto da primeira cena já aparece na primeira pintura (regra CSS antes de `has-experience`); o LCP passou a ser o título, igual ao FCP: ~0,16 s no desktop e ~0,99 s no celular emulado. Troca: a primeira cena perde a animação de entrada.
- **Efeito colateral medido e corrigido:** com o título visível desde a primeira pintura, a troca de fonte (CSS do @fontsource, `swap`, sem preload) mudava a quebra do título de 3 para 2 linhas, e o CLS de laboratório do desktop subiu de 0,0004 para 0,034. As fontes passaram para `next/font/local` (mesmos arquivos OFL, subconjunto latino, que cobre o português): preload no HTML e fonte reserva com métricas ajustadas. CLS voltou a ~0,0004.
- Inspeção visual feita sobre capturas reais (Chromium headless + SwiftShader). Problemas encontrados e corrigidos nesta rodada: texto rolando sob o cabeçalho e fora de sincronia; quadras/piscinas enterradas; POIs atrás do texto; névoa e véu do texto lavando a imagem; árvores esparsas nas serras com aspecto de “confete”; parede interna colada na câmera no interior; selo conceitual sobre o formulário.
- Celular (390×844), segunda passada: cabeçalho compacto; grupos de lazer em 2 colunas; filtros de área só na lista; POIs fora do campo do texto também em retrato; na conversa (fluxo normal) o cabeçalho ganha fundo próprio e o selo conceitual sai de cima do formulário (o aviso passa para o texto da cena); lote em destaque desce no quadro para não ficar sob o cartão; contagens da legenda sem quebra.
- **Bug real encontrado pelo E2E e corrigido:** o texto troca de cena pela rolagem bruta e a câmera pelo progresso amortecido; o runtime zerava o modo de construção ao ENTRAR em cada cena da câmera, desfazendo “Ver terreno vazio/Ver construção” clicado antes de a câmera chegar. Agora zera só ao SAIR de “imaginar”.
- **Bugs reais encontrados pelas capturas e corrigidos:** (a) no Chrome móvel a viewport de layout ia a ~441 px em 390 px (o campo de contraste decorativo da conversa, em fluxo normal, transbordava 70 px) — o E2E de overflow não emulava aparelho móvel e agora emula e confere `innerWidth`; (b) em 390×664 o texto fixo de “imaginar” passava da tela (botões e aviso de recuos inalcançáveis) — novo E2E mede o fim do texto de cada cena; (c) a qualidade adaptativa descartava intervalos > 250 ms para ignorar pausas do render sob demanda e, com isso, nunca reduzia o DPR justamente em aparelhos lentos — agora conta intervalos entre quadros desenhados em ticks consecutivos. `?q=` fixa o perfil (sem adaptação); as capturas usam `q=balanced` e a adaptação é medida à parte (seção `cycles`).
- Testes E2E acrescentados para os casos 5 (rolagem rápida com inversão: sem salto de pose entre quadros, converge, não prende), 6 (construção liga/desliga sem mudar lote/situação) e G3 (tour: ambientes, setas, ESC, retorno ao mesmo ponto). O filtro de console deixou de ignorar `WebGL: INVALID` (só ignora avisos de driver do SwiftShader).

### Diferença visual restante (honesta)
É um blockout procedural limpo, não um render final: chão e lotes ainda planos demais de perto; árvores low-poly genéricas; pavilhões e casas sem materiais/esquadrias reais; céu e serra estilizados; sem água animada, pessoas, carros ou mobiliário urbano detalhado; o masterplan legível mas com aparência de maquete. Desempenho medido só em renderização por software — falta medir em celular intermediário real.

### Ativos e dados que faltam (bloqueiam a versão final)
1. Polígono/topografia reais da área (ou decisão de manter território conceitual) e orientação solar real.
2. Masterplan oficial (quadras, lotes, medidas, ruas) e regras de construção com fonte.
3. Modelos/plantas das 3 casas do briefing (ou aprovação das volumetrias conceituais).
4. Estoque oficial com revisão (situação, preço/condições) e quem publica.
5. Nome público, marca e domínio; número comercial e política de privacidade para ativar contato.
6. Kit de vegetação/materiais autorais (licença verificada) ou orçamento de modelagem.

### Próximo passo material
Receber (1) e (2): sem geometria e regras reais, qualquer refinamento visual continua sendo maquete conceitual. Em paralelo: aprovar o blockout (T09) com o diretor criativo usando as capturas desta versão.

---

## 03/12/2026 — Devolutiva consolidada sobre a v0.1.0 e escopo da v0.2.0
**Fonte:** mensagem do usuário (devolutiva consolidada), com reenvio dos três ZIPs (SHA-256 conferido: idênticos aos já extraídos; nenhum arquivo do pacote falta — 16 vídeos e Zephyr presentes em `referencias/originais/`, fora do git).
**Estado declarado pelo usuário:** a v0.1.0 (commit `37630d6`, branch `claude/gracious-knuth-1jdnry`) foi publicada pelo usuário em https://set77-terrenos.vercel.app/ para avaliação. **Publicação não é aprovação estética, conclusão de escopo nem aceite final.** Esta execução não faz deploy (nenhum pedido de deploy nesta mensagem).

**04/12/2026 — reenvio da mesma devolutiva** (após reinício do contêiner da sessão): texto conferido, igual ao registrado aqui. ZIPs com SHA-256 idênticos aos já extraídos (parte 01 `25ddf49c…8b0345`, parte 02 `6ac2414d…9123ee`, parte 03 `5d1b386f…1b80`). Nada novo a incorporar; a execução segue nas etapas abaixo.

### O que a devolutiva pede (resumo fiel)
1. Estudar todo o material: 16 vídeos (aprofundar movimento e transições, quadro a quadro quando preciso), Zephyr, benchmarks SET77 em estado atual; separar vídeo assistido, quadros amostrados, código lido e comportamento testado.
2. Benchmarks (Imobiliário, AURA, SimFly, Solar, Araras, NutriStock) como referência de execução, preservando identidade própria; não importar marcas, contatos ou conteúdo.
3. **Quatro vertentes completas**, cada uma com narrativa própria e ao menos um cenário conceitual navegável:
   - Condomínio: território → chegada → portaria → lazer → masterplan → quadra → lote → implantação → casa → interior → atendimento; conferir cada amenidade na geometria, no conteúdo e na experiência; refinar a maquete atual.
   - Natureza e serras: paisagem → horizonte → acesso → terreno → relevo → ponto de implantação → construção → varanda/interior → vista → atendimento; chalé e casa de fazenda; sem ruas/quadras de condomínio.
   - Áreas industriais: contexto territorial → acesso → frente → perímetro → implantação → galpão → circulação → visão geral → atendimento; hipóteses identificadas como conceituais.
   - Grandes áreas: vista territorial → limites → setores → acesso → implantação principal → arquitetura → entorno → atendimento; mansão, casa de fazenda e organização de fazenda; o terreno é o protagonista; nada de produtividade, água, licenças ou potencial inferidos.
4. Continuidade cinematográfica: enquadramento com intenção, luz dirigida, ritmo, transições motivadas, texto sincronizado, mesmo terreno do início ao fim, casa por fora = planta = interior.
5. Acabamento: relevo, vegetação, arquitetura detalhada de perto, materiais, esquadrias, água, atmosfera; nada só para preencher.
6. Interface: remover das páginas públicas “A pergunta desta vertente”, “Jornada prevista”, “O que precisa de fonte antes de publicar”; avisos conceituais claros e discretos.
7. Funcionalidades preservadas e generalizadas (área industrial ou grande propriedade sem quadra/lote obrigatórios); contexto do interesse com vertente, área, ID, cenário e link; estado honesto de PDF, API, estoque, permissões e integrações.
8. Desempenho como direção (progressivo, LOD, instâncias, descarte, pausa); fallback com imagens coerentes, não só fundo CSS; SwiftShader só para comparação.
9. Execução em etapas com LOGBOOK a cada etapa.
10. Evidências por vertente (capturas desktop/celular, vídeo do percurso, avanço e retorno, seleção, implantação, troca de cenário, exploração, atendimento, sem WebGL; início/meio/fim das transições de maior impacto) e relatório separando funcionalidade, qualidade visual, comparação, limites do ambiente, dependências e pendências.

### Inventário curto (estado em `37630d6`)
| Item | Estado |
|---|---|
| Núcleo de dados (fonte única, mesmo ID em mapa/lista/ficha/3D/URL), filtros, busca vazia, links diretos, comparar, favoritos, interesse demo, sem WebGL, sem JS, reduced-motion, exploração e tour com retorno | **Implementado** (condomínio) |
| Condomínio 3D: relevo conceitual, vias, portaria, 14 amenidades, 179 lotes, 3 casas + 3 cenários, interior com corte, dia/noite | **Blockout procedural** (geometria simples, materiais lisos, árvores low-poly, céu em gradiente) |
| Natureza e serras, industrial, grandes áreas | **Ausentes** como experiência: só página informativa “em estudo” com conteúdo de bastidor |
| Modelo de dados para área sem quadra/lote, tipologias chalé/casa de fazenda/galpão/mansão/fazenda | **Ausente** (tipos assumem quadra/lote e casas de condomínio) |
| Fallback visual além de fundo CSS | **Ausente** (há mapa SVG e informação) |
| PDF da ficha, API, estoque real, permissões, integrações, canal comercial | **Ausentes** (fora da base; continuam PENDING) |
| Viável com os recursos desta sessão | Geometria e materiais procedurais em código (three.js), céu físico e mapa de ambiente gerados em runtime, texturas geradas em canvas, posters renderizados da própria cena, dados demo determinísticos das 3 novas vertentes, captura real dos benchmarks pelo navegador |
| Depende de arquivo/informação específica | Polígonos/topografia reais, masterplan oficial e regras, plantas das casas, estoque e responsável, marca/domínio/número comercial, fotos/drone licenciados, dados de zoneamento/infraestrutura industrial, área oficial e unidade regional das grandes áreas |

### Etapas desta execução
1. Escopo corrigido nos documentos → 2. direção e percursos das 4 vertentes → 3. assets procedurais → 4. as quatro experiências → 5. transições, interface e celular → 6. verificação funcional, visual e de desempenho → 7. v0.2.0 com evidências.

### Etapas 1–2 — referências em movimento, escopo e direção (03/12/2026)
- **Requisito:** devolutiva itens 1, 2, 3 e 9.
- **Feito:**
  - Os 16 vídeos foram amostrados inteiros a 1 qps (V11 a 0,5 qps).
  - Oito transições foram vistas quadro a quadro, a 3–8 qps: V02 0–8 s, V03 0–14 s, V05 4–9 s, V06 13–25 s, V10 22–30 s, V13 5–11 s, V15 2–8 s e V16 2–7 s.
  - Os cinco sites SET77 no ar foram rolados em 11 posições no desktop (1440×900) e no celular (iPhone 13), no Chromium headless com SwiftShader. Foram registrados HTTP, canvases, fontes e console.
  - NutriStock continua respondendo **404 Not Found** no endereço histórico. Nada foi clicado nem enviado nos sites.
- **Decisões:**
  - A revelação de implantação passa a ter quatro tempos, seguindo V15: contorno → arame → volume → corte. É sempre o mesmo objeto.
  - Isolar o terreno escolhido antes do corte (V13).
  - Perímetro que cresce, nome do terreno no chão e medida que conta (V02), sempre com números do estudo.
  - Rota de acesso desenhada (V02, V08).
  - Pausa editorial em cartão uma única vez na natureza (V16).
  - Composição própria para o celular (Solar).
  - Núcleo: estudo de condomínio ou de terreno livre, jornada por vertente e kit de mundo por vertente, sem reescrever o que funciona.
- **Arquivos:**
  - `referencias/ANALISE_DE_MOVIMENTO_V0.2.md` (novo);
  - `direcao/DIRECAO_V0.2.md` (novo: caminhos, cenas, câmera e tipologias das quatro vertentes);
  - `produto/VERTENTES.md`, `direcao/STORYBOARD.md` e `referencias/COBERTURA_E_LIMITES.md` (escopo corrigido).
- **Evidência:** as folhas e capturas ficam no scratchpad da sessão, porque são mídia de terceiros e não vão para o git. O tipo de cada observação está marcado no documento.
- **Diferença visual que permanece:** ainda nenhuma. Esta etapa só define a direção.
- **Próximo:** generalizar o núcleo (estudo, terrenos, jornadas, mundos) e construir as três novas experiências.

### Etapas 3–4 — núcleo generalizado, assets procedurais e as três novas experiências (03–04/12/2026)
- **Requisito:** devolutiva itens 3, 4, 5 e 7 (vertentes completas; terreno livre sem quadra/lote obrigatórios).
- **Feito (código):**
  - Núcleo: `Study = Masterplan | LandStudy`, uma jornada por vertente (`features/journey/shots.ts`), um kit de mundo por vertente (`spatial/worlds/*`) com contrato único (terrenos, poses, marcadores, construção, órbita, sombra, névoa, descarte). O condomínio foi embrulhado sem reescrever suas poses nem a camada de lotes.
  - Dados demo determinísticos (`scripts/generate-land-studies.mjs` → `data/demo/serra-01|polo-01|fazenda-01.json`): 5 terrenos na serra, 4 áreas industriais, 3 propriedades. Áreas em m² abaixo de 1 ha e em hectares acima (1 ha = 10.000 m²); alqueire nunca convertido.
  - Relevo próprio por vertente, com platô de implantação dinâmico (média do relevo no centro e nos cantos, corte/aterro equilibrados, conceitual). Estradas, água, porteiras, cercas de divisa, núcleo urbano genérico e galpões de contexto sem marca.
  - Camadas de leitura: rota de acesso desenhada, curvas de nível a cada 2 m (relevo conceitual), nome do terreno no chão, perímetro que se percorre, setores ilustrativos e tráfego instanciado na rodovia/docas — todas com aviso de que são hipóteses.
  - Tipologias: chalé de encosta e casa de fazenda (natureza); galpão logístico, galpão com administrativo e módulos (industrial); mansão contemporânea, casa-sede e sede organizada como fazenda (grandes áreas). Exterior, planta e interior são o mesmo objeto, com corte da cobertura e tour.
  - Interface: as páginas `/terrenos/natureza`, `/terrenos/industrial` e `/terrenos/grandes-areas` são jornadas completas (não há mais “em estudo”). `/terrenos/condominio` redireciona para a jornada do condomínio. Páginas estáticas de estudo e de ficha passaram a cobrir os quatro estudos; ficha, lista, comparação, mapa 2D e atendimento usam o substantivo da vertente (lote, terreno, área, propriedade) e nunca exigem quadra.
  - Contexto do interesse: vertente, estudo, terreno com ID, área, situação (“não informada · estudo sem estoque” fora do condomínio), cenário e link de retomada `/terrenos/<vertente>?terreno=<ID>&cenario=<cenário>`.
- **Correções encontradas na inspeção visual real (SwiftShader, 1440×900):**
  - As estradas dos terrenos livres eram geradas, mas não apareciam: a faixa tinha os triângulos virados para baixo e o descarte de faces escondia tudo quando vista de cima. A ordem dos vértices foi corrigida na faixa das estradas e na rota de acesso. O leito também passou a ser tingido no próprio relevo, o que o deixa legível de longe e sem frestas.
  - Ajustes de câmera:
    - Implantação (natureza) mais aberta.
    - Terrenos e perímetro centrados entre o conjunto e o terreno em foco, para que a etiqueta entre na faixa livre do quadro.
    - Conversa com a construção no alto-centro, longe do texto e do formulário.
    - Entorno das grandes áreas fora da mata ciliar e acima das copas.
    - Circulação industrial mais próxima das docas.
  - Grandes áreas: névoa reduzida, pasto mais verde e borda irregular nas matas, que eram retângulos.
  - Etiquetas de terreno e marcos com estilo próprio.
- **Testes nesta etapa:**
  - `tsc` ok; `vitest`: 34 testes ok, incluindo contrato dos dados, IDs, geometria, títulos, busca, área, retomada e marcadores; `next build`: 203 páginas estáticas.
  - E2E novo `tests/e2e/land.spec.ts`: 9 casos × 3 vertentes, mais celular. Primeira rodada no desktop: 26/27; a falha foi a etiqueta de T2, que ficava sob o texto, e foi corrigida pela câmera. O caso foi repetido e passou nas 3 vertentes. A rodada completa está registrada na etapa 6.
- **Diferença visual que permanece:**
  - A geometria continua procedural e de baixa poligonagem, como em todas as vertentes: árvores low-poly, materiais lisos e céu em gradiente.
  - As matas de longe ainda leem como pontos espalhados.
  - A vista territorial das grandes áreas continua com pouco contraste.
  - Os interiores são volumetria simplificada.
- **Dependências reais:** polígonos e topografia reais, zoneamento e infraestrutura reais (industrial), área oficial e unidade regional (grandes áreas), plantas reais. Sem esses dados, tudo continua rotulado como estudo conceitual.

### Etapa 5 — transições, interface, celular e fallback (04/12/2026)
- **Requisito:** devolutiva itens 5, 6, 7 e 8 (continuidade, acabamento por tela, interface sem bastidor, fallback cuidado).
- **Feito (código):**
  - **Piscinas do condomínio:** estavam invisíveis desde a v0.1.0, porque o deck usava `polygonOffset` e cobria a água quase coplanar. Agora o deck é gerado com recortes onde ficam as piscinas. Cada piscina tem tanque rebaixado (fundo e quatro paredes em azulejo), raias no fundo, cordas de raia, água translúcida e borda em concreto. São duas semiolímpicas de 10 raias e uma infantil, sempre como proposta demonstrativa.
  - **Pérgola e playground:** a pérgola, que invadia a piscina, foi deslocada. O playground ganhou escorregador e gangorra.
  - **Seleção nos terrenos livres:** o anel circular de seleção ficou só no condomínio. Nos terrenos livres o destaque é o próprio contorno do terreno, porque um anel sobre uma propriedade de vários hectares lia como um alvo.
  - **Pôsteres por vertente:** são renderizados da própria cena (`scripts/qa/render-posters.mjs` → `public/posters/<vertente>-wide|tall.jpg`). Há composição horizontal para o desktop e vertical para o celular. Viram o fundo da camada fixa enquanto o 3D monta e quando ele não existe. Antes o fundo era um gradiente CSS igual para todas.
  - **Modo plano sem WebGL:** sem WebGL, ou com o 3D recusado, com erro ou com o contexto perdido, `html.is-flat` tira as cenas da camada fixa e as põe em fluxo normal. Mapa 2D, lista, ficha e formulário passam a rolar como página comum. No celular o mapa ficava preso dentro da camada fixa e transbordava.
  - **Interface:** títulos, situação e contexto por vertente:
    - lote, terreno, área ou propriedade;
    - “Situação não informada · estudo sem estoque, preço ou disponibilidade” fora do condomínio;
    - o código do lote aparece no contexto do interesse quando o título não o traz.
  - **Ficha estática:** “Ver no lugar (3D)” leva ao mesmo ID na jornada, com o cenário quando houver.
  - **Textos removidos:** “A pergunta desta vertente”, “Jornada prevista” e “O que precisa de fonte antes de publicar” já tinham saído na etapa 3. Os avisos ficaram curtos, perto do dado a que se referem.
- **Inspeção visual real (SwiftShader 1440×900, closes por amenidade):** society, futsal, vôlei, beach tênis, portaria, salão de festas e academia legíveis. As piscinas passaram a aparecer. Os pôsteres foram conferidos nas duas proporções.
- **Diferença visual que permanece:**
  - O pôster vertical das grandes áreas tem céu demais, cerca de 40% do quadro.
  - As árvores continuam low-poly.
  - A borda das matas setoriais ainda fica reta no limite da propriedade.
- **Próximo:** verificação completa (etapa 6) e evidências por vertente.

### Etapa 6 — verificação funcional, visual e de desempenho (04/12/2026)
- **Requisito:** devolutiva, itens “Verificação” e “Evidências”; `qa/ACEITE.md` (critérios por vertente acrescentados nesta etapa).
- **Como foi feita:** suíte E2E completa, uma passada de revisão (desktop, transições e estados de natureza, industrial e grandes áreas, em `qa/tmp/`, fora do git) e a captura final das quatro vertentes no build final, com `scripts/qa/capture-journeys.mjs`. Cada imagem foi aberta em folhas de contato e as decisivas em tamanho real.
- **Problemas encontrados e corrigidos nesta etapa:**
  1. **Clique no mapa 2D perdido sem WebGL (condomínio, intermitente sob carga):** no modo plano, o `focusin` do link rolava a página até a posição da cena no layout fixo entre o mousedown e o click. O salto foi desligado no modo plano.
  2. **Texto além do selo no celular baixo (390×664):** perímetro industrial, limites das grandes áreas e implantação industrial. “Explorar livremente” e “Mapa 2D” passaram a dividir a mesma linha; o texto de apoio da implantação sai em telas baixas.
  3. **Construção escondida sob os cartões no celular:** nas três vertentes de terreno, e em parte no condomínio, a casa, o galpão ou a sede ficavam atrás da lista de cenários. No celular, os cenários viraram fichas só com o nome, e a câmera da implantação e do “imaginar” desce a construção para a faixa livre.
  4. **Etiquetas 3D sobre o texto no celular:** a faixa livre agora começa abaixo do texto real da cena ativa, medido no DOM, e termina no selo. Antes era 62% da altura.
  5. **Botão de contorno ilegível sobre mata escura:** ganhou fundo de papel sobre a cena.
  6. **Interior ilegível no meio da cena (natureza e grandes áreas):** o meio da cena caía na interpolação entre a fachada ou a varanda e a planta, e o quadro mostrava o piso de perto. Agora há uma pausa na planta com a cobertura já aberta, e a planta do chalé ficou mais aberta.
  7. **Nome no chão cortado:** “A2 · Frente Centra”. O corpo do texto agora se ajusta à largura.
  8. **Etiqueta 3D sobre o texto em notebook (1280×720, vídeo):** a coluna do texto começava a liberar etiquetas em 46% da largura, fixo. Em 1280 px a caixa do texto vai até 591 px (46% = 589), e a lista de lazer vai até 651 px (678 px em 1440). A margem agora parte da borda direita real do texto da cena ativa, medida no DOM, e conta o que a etiqueta ocupa à esquerda do ponto: a bolinha de 34 px nos equipamentos e meia etiqueta nos terrenos.
  9. **Texto além da tela em notebook:** a E2E de desktop só cobria 1440×900. Medido nas 4 vertentes, em 1280×720, 1366×768 e 1280×650 (o tamanho de janela de um notebook 1366×768 com a barra do navegador), o texto passava do selo em até 200 px. Os cenários, “Explorar livremente” e “Mapa 2D” ficavam fora de alcance: na imaginação do condomínio, no perímetro e na implantação industrial, nos terrenos e na implantação da natureza, e no território, nos limites e na implantação das grandes áreas. O texto passou a apertar em degraus por altura (≤ 860, ≤ 680 e ≤ 620 px):
     - menos respiro no topo;
     - título proporcional à altura;
     - margens menores;
     - cenário numa linha só, com nome e medida;
     - abaixo de 620 px, sai o texto de apoio das cenas com controles.

     Entrou na E2E uma verificação em 1280×650 e 1366×768 para as quatro vertentes.
  10. **Sombra da casa pronta ao voltar pela implantação (natureza, industrial e grandes áreas):** visto em `transicao-implantacao-4-reverso-inicio`. O mapa de sombras só era refeito 220 ms depois que a construção parava de mudar. Ao voltar, a casa se desfazia, mas a sombra dela inteira continuava no chão; num teste, ainda estava lá 1,1 s depois e tinha sumido aos 3 s. Agora o mapa é refeito uma vez no começo de cada mudança de construção ou corte. Repetido o teste, a sombra não está lá em 1,1 s.
  11. **“lotes” na URL das vertentes de terreno:** o texto da ficha estática já não falava em lote, mas a URL ainda era `/empreendimentos/<estudo>/lotes/<id>` para uma área industrial ou uma propriedade. O segmento passou a ser o da vertente: `lotes` só no condomínio; `terrenos`, `areas` e `propriedades` nas outras. A âncora da lista segue o mesmo segmento. O caminho com `lotes` responde 404 fora do condomínio, e a E2E confere isso nas três vertentes.
  12. **Concordância no resumo do interesse:** “Tenho interesse no Fazenda 01” e “no Serra 01”. O título do mapa da ficha estática e a lista do estudo tinham o mesmo erro. O estudo demonstrativo passou a declarar o gênero do nome (`feminine`), e os textos concordam com ele; o teste unitário confere “na Fazenda 01”, “na Serra 01” e “no Polo 01”.
  13. **Testes de encaixe do texto medindo a cena errada:** na suíte completa, 6 testes de notebook falharam esperando a cena ativa (“enter”, “porch”, “circulation”, “surroundings”). O helper rolava até 45% da seção no DOM, mas a seção tem altura faixa × vh e o progresso do app divide por (altura − janela). Nas cenas finais, o ponto caía na cena seguinte, e o acerto dependia da altura da janela: no celular, os testes passavam por acaso. O helper `scrollToSceneMid` usa o mesmo cálculo do app, e os testes do celular passaram a usá-lo. Com a medida certa, o texto cabe em todas as cenas nos três tamanhos baixos. Na mesma rodada, o explorar da natureza não terminou em 15 s: a transição de 1,25 s precisa de pelo menos 21 quadros (dt limitado a 0,06 s), e em SwiftShader cada quadro da natureza leva até ~1 s. A espera passou a 45 s.
  14. **Problemas do próprio script de captura:**
     - o mapa 2D do condomínio fica no masterplan;
     - o corte do condomínio passa do fim da cena;
     - o tour era capturado no meio do arco da câmera, porque em SwiftShader a transição de 1,15 s leva vários segundos reais. `info().moving` foi exposto e a captura espera a câmera assentar;
     - o vídeo incluía a montagem do 3D;
     - a folha de quadros cobria só o começo do vídeo;
     - o quadro “fim” do corte caía no último 0,01 da faixa, quando a cobertura já volta a fechar. Na natureza, no industrial e nas grandes áreas, aparecia o telhado quase fechado. O fim registrado agora fica antes do fechamento, e as transições dessas três foram recapturadas.
- **Revisão de uma nota da etapa 5:** o céu ocupa cerca de 25% do pôster vertical das grandes áreas, não 40%, e é ali que fica o texto no celular. O pôster ficou como está.
- **Resultados:** ver `qa/evidence/v0.2.0/RELATORIO.md`. Os números vêm de `metrics.json` e os comandos estão listados com o resultado real.


### Etapa 7 — v0.2.0 com evidências por vertente (04/12/2026)
- **Requisito:** devolutiva, itens “Evidências” e “Relatório”.
- **Código medido:** `5453170` (build de produção com 203 páginas estáticas). Os testes E2E foram corrigidos em `9e81b50`, sem mudar `src`. As evidências e o relatório entram no commit seguinte, sem mudar código.
- **Evidências:** `qa/evidence/v0.2.0/`. Há uma pasta por vertente (`1-condominio`, `2-natureza`, `3-industrial`, `4-grandes-areas`), com capturas desktop e celular, transições com início, meio, fim e reverso, estados, sem WebGL, vídeo de ida e volta com folha de quadros, e `metrics.json`. Foram gerados por `npm run qa:journeys`: uma rodada completa no build de `a763b5b` e recapturas parciais no build de `5453170`, registradas em `metrics.json` (`partialRecapture`). As recapturas foram as transições da natureza, do industrial e das grandes áreas (fim do corte), os estados da natureza e das grandes áreas (concordância no resumo do interesse) e o JS inicial. Entre os dois builds só mudaram o ponto de captura e a concordância, sem efeito em câmera, cena, layout ou desempenho.
- **Testes nesse build:**
  - `npm run typecheck`: sem erros. `npm test`: 34/34 em 6 arquivos. `npm run build`: 203 páginas estáticas.
  - `npm run test:e2e`: 61/61 (15,3 min) em `9e81b50`. A primeira rodada completa, em `5453170`, deu 54/61; as 7 falhas eram dos testes (problema 13 da etapa 6), não do app. Corrigido o helper e a espera, as 16 afetadas passaram, e depois a suíte inteira.
- **Relatório:** `qa/evidence/v0.2.0/RELATORIO.md`, com seis partes: funcionalidade, qualidade visual, comparação, limites do ambiente, dependências de dados reais e pendências.
- **Publicação:** o projeto na Vercel publica em produção a cada push nesta branch, e os commits desta sessão foram ao ar assim, sem deploy manual. Quando o usuário pediu para publicar (04/12/2026), a produção já estava em `68e511a`. Conferi https://set77-terrenos.vercel.app/ num navegador (SwiftShader, 1440×900 e 390×844): as quatro jornadas abrem com o 3D, não há erro de página, as fichas novas respondem 200 e o caminho antigo com `lotes` responde 404 fora do condomínio. Publicar não é aprovação estética nem aceite final.
- **Diferença visual que permanece:** ver a seção 3 do relatório. A lógica de percurso está próxima das referências. O acabamento está longe: luz única, vegetação low-poly, arquitetura sem esquadrias reais, nenhuma fotografia. Ficaram de fora isolar o terreno (V13), a medida que conta (V02) e a pausa em cartão na natureza (V16).
- **Próximo passo material:** dados reais por vertente (polígono e topografia, masterplan e regras, plantas, estoque e canal comercial) e aprovação da direção visual. Sem dependência externa, pode avançar a luz dirigida ao longo do percurso, o isolamento do terreno, a vegetação e as esquadrias.

### Etapa 8 — landing contínua com as quatro vertentes (04/12/2026)
- **Requisito (mensagem do usuário, 04/12/2026):** condomínio, natureza e serras, áreas industriais e grandes áreas na mesma landing, uma embaixo da outra e nessa ordem. Nada de escolher capítulo, clicar em “Abrir a jornada” ou ir para outra página: rolando, aparece tudo. O fundo tem de ser contínuo, sem borda, risco, barra ou traço, sem sensação de troca de página ou de seção.
- **Decisão:** a página inicial passa a ter as quatro jornadas em sequência. Cada vertente continua com o seu mundo 3D, a sua narrativa e o seu estado (mesmo ID por terreno, link direto, explorar, tour, modo sem WebGL). Não juntei os quatro mundos numa geografia só porque isso reescreveria a base. As jornadas já existentes viraram blocos da mesma página.
- **Como a passagem funciona:**
  - No fim de cada vertente, a faixa que era da conversa vira a passagem: a câmera sobe para a vista aérea e o texto anuncia a seguinte (“Na sequência · Natureza e serras”).
  - Na altura de tela seguinte, o palco da próxima vertente entra por cima do anterior, com opacidade presa à rolagem. A anterior continua por baixo até ser coberta: em nenhum ponto aparece um fundo vazio, uma faixa ou uma borda.
  - O texto troca quando a próxima vertente passa do meio da tela, e o cabeçalho passa a falar com ela (Lotes → Terrenos → Áreas → Propriedades; Conversar abre o interesse com o contexto dela).
  - O 3D de cada vertente só é montado quando ela chega a 2,5 telas de distância, e é desmontado a mais de 4. Na prática ficam no máximo duas montadas ao mesmo tempo. Palco fora da tela não desenha (`setActive` no runtime).
- **O que saiu:** os cartões das quatro vertentes (“Abrir a jornada”) no início de cada jornada. No condomínio ficou uma linha de texto com as quatro, em ordem, e “Role para descer por todas”, sem link. A conversa existe só no fim da página (grandes áreas).
- **Endereços:** `/terrenos/<vertente>` redireciona para `/#<vertente>`. O link de retomada e o “Ver no lugar (3D)” da ficha estática levam a `/?terreno=<id>#<vertente>`, e a página desce até a escolha daquela vertente com a ficha aberta. As âncoras das cenas levam o slug da vertente depois da primeira (`#natureza-acesso`), para não repetir ids.
- **Testes:** `npm run typecheck` sem erros; `npm test` 34/34; `npm run build` com 203 páginas; `npm run test:e2e` 64/64 (17,6 min) no build final, incluindo o novo `tests/e2e/landing.spec.ts`. A primeira rodada completa deu 57/64. Seis falhas eram dos testes, que buscavam elementos na página inteira e agora encontram as quatro vertentes; foram restritos ao bloco de cada uma. Uma era defeito real: os rádios de cenário das quatro vertentes tinham o mesmo `name` e, na mesma página, viravam um grupo só. Agora cada vertente tem o seu, e o teste da landing confere isso.
- **Inspeção visual real:** capturas da passagem, de 25%, 50% e 75% da entrada e da abertura de cada vertente, em 1440×900 e 390×844, nas três passagens (`qa/evidence/landing-continua/`, 32 imagens, todas abertas).
- **Limites e pendências:**
  - A passagem é uma fusão entre dois mundos, não um voo contínuo sobre uma geografia única. Uma geografia só, com as quatro vertentes no mesmo terreno, é o passo seguinte se a direção quiser.
  - A conversa do fim fala da propriedade das grandes áreas. Para as outras vertentes, o interesse sai pelo Conversar do cabeçalho enquanto se está nelas.
  - Ao descer rápido, a vertente seguinte pode aparecer primeiro como pôster (quadro renderizado da própria cena) enquanto o 3D monta. Em SwiftShader leva de 4 a 7 s; em GPU real não foi medido.
  - No celular, o título da passagem da natureza para as áreas industriais fica sobre mata escura e perde contraste.
  - LCP, CLS e INP da página com quatro vertentes não foram medidos.
