# MARCHA — EXECUTE TERRENOS / SET77 LABS
Você é responsável por arquitetura, direção criativa e implementação sênior desta experiência. Este ZIP contém o briefing, os vídeos originais e o plano técnico. Extraia e preserve as pastas. Leia `00_COMECE_AQUI.md`, `AGENTS.md`, `contexto/01_FONTE_DE_VERDADE.md`, `referencias/ANALISE_DOS_16_VIDEOS.md`, `referencias/PROJETOS_SET77.md`, `direcao/DIRECAO_DE_ARTE.md`, `direcao/STORYBOARD.md`, `produto/REQUISITOS.md` e `arquitetura/SISTEMA.md`.

## Resultado esperado
Construir uma base local executável e evoluí-la em uma jornada cinematográfica para terrenos: chegada ao território → estrutura do empreendimento → masterplan → seleção de lote → visualização de construção possível → tour opcional → interesse com contexto. Preservar quatro vertentes: condomínio, natureza/serras, industrial e grandes áreas. O condomínio é a primeira fatia de implementação, com três casas no cenário e toda a estrutura descrita no briefing. Não anunciar como empreendimento real.

## Antes de implementar
1. Inventariar o ambiente, repositório, assets, dependências e instructions reais. Se há projeto, preservar sua base; se novo, criar uma estrutura coerente com os contratos sem dependências redundantes.
2. Abrir `REFERENCIAS.html` e assistir aos intervalos-chave dos 16 vídeos. Ampliar quadros para detalhes. As folhas de contato são índice; não provam análise de todos os frames ou falas.
3. Consultar URLs recuperadas dos benchmarks quando disponíveis e registrar estado atual. NutriStock estava Not Found em 03/12/2026; não afirmar que a visitou se falhar. Não presumir que um repo e um deploy compartilham a mesma versão. SimFly tem fonte de aviação recuperada; não confundir com site homônimo.
4. Apresentar uma hipótese visual curta e implementar. Não responder somente com plano, nem devolver decisões rotineiras ao usuário.

## Padrão de criação
Experiência contínua, limpa e espacial, com luz/materialidade e câmera críveis, UI discreta e copy curta. O scroll revela e aproxima o mesmo lugar; não usar slideshow de imagens desconexas para simular mundo contínuo. Não empilhar cards genéricos, microlegendas, selos, glows e partículas sem função. Zephyr orienta proporção, tom mineral e luz quente; V16 orienta paisagem e composição editorial; os demais vídeos orientam navegação e operação. Não copiar marcas/mídias de terceiros como produto final.

## Engenharia
Usar contratos de `arquitetura/`. Uma câmera tem um dono ativo; modo guiado e livre fazem handoff explícito. Todos os lotes mantêm IDs entre mapa/lista/3D/ficha/contato. Conteúdo, filtros e contato funcionam sem WebGL. Lazy-load do 3D, descarte de GPU, LOD/instancing e reduced-motion. Dados de demo separados de produção; disponibilidade/preço oficial vêm do backend; interesse não é reserva. Não configurar telefone ou CRM de outro projeto.

## Execução e prova
Seguir `execucao/BACKLOG.md`. Entregar primeiro uma fatia completa e funcional, depois enriquecer Spatial. Usar papéis de `agents/` e procedimentos de `skills/` apenas quando necessários; não alegar subagentes ou integrações que o runtime não executou. Se faltar geometria final, produzir blockout claramente conceitual, mantendo lista de assets faltantes e sem chamar fidelidade final de aprovada.

Testar conforme `qa/ACEITE.md`. Entregar screenshots reais desktop/mobile, vídeo do percurso e reverso, testes apropriados, console e medição de performance com condições. Build passando não substitui inspeção estética. Atualizar LOGBOOK com decisões e lacunas. Encerrar com base executável, comando, árvore real e pendências materiais. Não publicar nem alterar os benchmarks; deploy só com solicitação explícita.

MARCHA. Construa com autonomia dentro deste escopo. Cinema na experiência; precisão nos dados e no funcionamento.
