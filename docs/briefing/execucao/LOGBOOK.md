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
Pacote e visualizador local entregues. Landing final, 3D autoral, disponibilidade, painel, API e integrações: não implementados neste pacote. (Atualização: a base local 0.1.0 foi implementada — ver a entrada de 03/12/2026 abaixo.) Áudio integral e todos os frames individuais: não auditados; originais preservados para revisão. Nome público e dados reais: pendentes.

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
