# TERRENOS · SET77 Labs — base local (v0.1.0)

Jornada espacial para conhecer terrenos: **território → chegada → vida cotidiana → masterplan → escolher o lote → imaginar a construção → entrar (tour opcional) → conversar com contexto**.

> **Estudo conceitual.** Geometria, lotes, situações e casas são fictícios. Não representa empreendimento, estoque, preço ou aprovação real. Nenhum contato é enviado: o interesse é preparado localmente.

## Rodar
Requer Node 22.

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

Abra http://localhost:3000. Desenvolvimento com recarga: `npm run dev`.

Parâmetros úteis na URL: `?lote=e01-b07` (abre a ficha), `?nowebgl` (força o caminho sem 3D), `?q=static|balanced|full` (fixa o perfil de qualidade; sem `?q`, DPR e densidade se ajustam ao tempo de quadro medido), `?motion=reduce`, `?qa` (expõe `window.__TERRENOS_QA__` para testes).

## Verificar
```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run test:e2e
```

Evidências (capturas desktop/celular, vídeo ida e volta, métricas, console) com o servidor de produção na porta 3077:

```bash
npx next start -p 3077
```

```bash
npm run qa:evidence
```

Saída em `qa/evidence/v0.1.0/`. As medições usam Chromium headless com WebGL por software (SwiftShader): servem para comparar versões, não representam GPU real.

## Estrutura
```
data/demo/estudo-01.json      masterplan demo (gerado: npm run data:generate)
scripts/generate-masterplan.mjs  gerador determinístico do estudo
scripts/qa/                   captura de evidências
src/domain/                   tipos, lotes, filtros, geometria, vertentes
src/adapters/                 repositório/estoque (demo isolado em adapters/demo)
src/features/                 seleção (store), jornada (máquina, cenas, POIs), interesse
src/spatial/                  runtime 3D sob demanda: relevo, mundo, câmera, atmosfera
src/components/               experiência, mapa SVG, formulário, interface
src/app/                      rotas: / (landing contínua com as quatro vertentes em sequência), /terrenos/[vertente] (redireciona para /#<vertente>), /empreendimentos/[slug], /empreendimentos/[slug]/[segmento]/[id] (lotes no condomínio; terrenos, areas, propriedades nas outras)
tests/unit, tests/e2e         Vitest e Playwright
docs/briefing/                pacote de arquitetura e referências (fonte das decisões)
```

## Contratos que não podem quebrar
- Um ID de lote é o mesmo no mapa, na lista, no 3D, na ficha, na URL e no resumo de interesse.
- Conteúdo, filtros, fichas e interesse funcionam sem WebGL (e as páginas internas, sem JavaScript).
- Uma câmera, um dono por vez: `director | transition | orbit | tour`; sair do explorar/tour restaura a jornada.
- Interesse não é reserva. Sem número comercial próprio configurado, não há WhatsApp; nenhum dado de outro projeto SET77 é herdado.
- Dados demo ficam em `data/demo` e `src/adapters/demo`; produção exige fonte oficial com revisão.

Decisões, lacunas e ativos faltantes: `docs/briefing/execucao/LOGBOOK.md`.
