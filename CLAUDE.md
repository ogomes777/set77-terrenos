# Claude Code — TERRENOS
Leia primeiro `docs/briefing/AGENTS.md`, `docs/briefing/PROMPT_MESTRE.md` e `docs/briefing/00_COMECE_AQUI.md`. Decisões e evidências vão em `docs/briefing/execucao/LOGBOOK.md`; aceite em `docs/briefing/qa/ACEITE.md`.

- Não declarar inspeção, teste, deploy ou aprovação que não aconteceram.
- Não inventar preço, disponibilidade, distância, orientação solar ou restrição urbanística como fato.
- Não publicar nem fazer deploy sem pedido explícito; não alterar os benchmarks.
- Mesmo ID de lote em todas as camadas; dados demo só em `data/demo` e `src/adapters/demo`.
- Antes de entregar: `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e` e inspeção visual de capturas reais.
