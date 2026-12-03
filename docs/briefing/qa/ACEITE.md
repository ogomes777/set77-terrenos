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
