# Plano de aceite e evidência
## Critérios de liberação
| Gate | Entrega | Evidência necessária |
|---|---|---|
| G0 Referências | Manifesto, fontes, decisões e lacunas | Vídeos consultados com intervalos; sem alegar transcrição inexistente |
| G1 Direção | Storyboard, layout e frame-alvo | Capturas de estudo desktop/mobile; registro da decisão |
| G2 Fatia | Chegada → lote → cenário → interesse | Vídeo de navegação real com seleção preservada |
| G3 Spatial | Orbit/tour/retorno e fallback | Teste com WebGL e sem WebGL |
| G4 Dados | Estoque e lead reais quando configurados | Integração em ambiente de teste e casos de falha |
| G5 Qualidade | Mobile, performance e acesso | Console, métricas, screenshots e testes |
| G6 Release | Versão pronta para publicar | Lista de pendências e pedido de deploy quando aplicável |

## Casos funcionais necessários
1. Selecionar lote por mouse, toque e lista; mesmo ID e ficha.
2. Filtrar sem resultados, limpar e recuperar coleção.
3. Reabrir link direto de lote válido/inexistente/retirado.
4. Entrar em exploração, orbitar, selecionar e sair; câmera não disputa scroll.
5. Subir/descer rápido e inverter direção; sem tela vazia, pin preso ou salto de pose.
6. Mostrar construção e remover; não muda polígono nem status.
7. Falha ao carregar modelo: poster e seleção continuam.
8. Sem JS: conteúdo editorial e contatos configurados continuam disponíveis.
9. Formulário inválido/erro/retry/sucesso idempotente; demo jamais diz enviado.
10. Atualização concorrente do lote produz 409 e nova disponibilidade.
11. Operador sem permissão não altera estoque; usuário público não lê interessados.
12. PDF mostra código, revisão, fonte, caráter conceitual e link corretos.
13. Layout 360×800, 390×844, 768×1024, 1440×900 e 1920×1080; sem overflow.
14. Teclado, leitor de tela básico, reduced-motion, sem áudio automático.

## Fidelidade visual
Comparar composição, proporção, posição da câmera, direção de luz, continuidade de geografia, densidade de UI, escala tipográfica e transições. Não comparar a cor do Instagram nem copiar cenários de terceiros. Capturar começo/meio/fim e reverso de cada transição no mesmo viewport. Dizer qual diferença é intencional e qual falta resolver.

## Evidência final
Criar `qa/evidence/<versao>/` com screenshots, vídeo, dados de performance e relatório. Registrar testes como PASS/FAIL/PENDING, nunca marcar pendente como pass. Build/typecheck/lint são apropriados quando houver código; não criar testes que só buscam string no HTML para fingir QA visual.

## Evidência por vertente (a partir da v0.2.0, devolutiva de 03/12/2026)
Vale para condomínio, natureza e serras, áreas industriais e grandes áreas. Cada uma entrega em `qa/evidence/<versao>/<n>-<vertente>/`:
1. Capturas desktop (1440×900) e celular (390×844) no meio de cada cena.
2. Vídeo do percurso completo, avanço e retorno na rolagem, com rolagem real (roda do mouse), não com saltos de posição.
3. Seleção da área (link direto e toque no mapa 2D) com o mesmo ID na ficha, na URL e no 3D.
4. Revelação da implantação: início, meio e fim, mais o reverso até o início.
5. Troca de cenário quando houver mais de um compatível com a área; registrar quando não houver.
6. Exploração e retorno ao mesmo ponto da rolagem (diferença em px registrada).
7. Atendimento com contexto: vertente, estudo, área com ID, cenário e link de retomada; demo diz que nada foi enviado.
8. Alternativa sem WebGL: pôster da própria vertente, mapa 2D em fluxo normal e ficha pelo mesmo ID, no desktop e no celular.
9. Pelo menos duas transições de maior impacto além da implantação (uma própria da vertente e o corte para o interior), com início, meio e fim.
10. Métricas com condições declaradas (draw calls por cena, acúmulo em ciclos, JS inicial). Medição em SwiftShader só compara versões.

Industrial e grandes áreas não podem depender de quadra ou lote em nenhum desses passos. Uma amenidade ou setor cadastrado no JSON só conta como apresentado quando aparece numa captura real e foi inspecionado.
