# TERRENOS — SET77 Labs · Pacote de execução V1
03/12/2026 · direção para uma experiência cinematográfica de terrenos e loteamentos.

## Como começar
1. Leia este arquivo, `AGENTS.md`, `contexto/01_FONTE_DE_VERDADE.md` e `PROMPT_MESTRE.md`.
2. Abra `REFERENCIAS.html`: contém os 16 vídeos originais, imagem Zephyr, folhas de contato, marcação temporal e controles de reprodução.
3. Leia `referencias/ANALISE_DOS_16_VIDEOS.md` e `direcao/STORYBOARD.md` lado a lado. Cada mecanismo tem origem e aplicação.
4. Leia `produto/REQUISITOS.md`, `arquitetura/SISTEMA.md`, `arquitetura/ESTADOS.md` e `execucao/BACKLOG.md`.
5. Execute uma fatia completa: chegada → masterplan → selecionar lote → ficha → visualizar construção → preparar interesse.
6. Use os papéis em `agents/` e procedimentos em `skills/` conforme a tarefa. São instruções portáteis de projeto, não integrações instaladas nem agentes já executando.
7. Compare a experiência implementada com os vídeos. Registre evidências conforme `qa/ACEITE.md`.

## O que está entregue
Arquitetura, direção, roteiro de câmera/scroll, mapeamento de referências, requisitos por vertente, contratos de dados e API, fluxos comerciais, plano de assets 3D, plano de QA, papéis de agentes, procedimentos especializados, prompt e acervo original indexado. O visualizador é funcional e local. Este pacote não é uma landing final, backend implantado ou modelo 3D pronto.

## Escopo e precisão da pesquisa
ZIP aberto e todos os seus 16 vídeos inventariados; 693,29 segundos no total (11m33s). Inspeção visual de 347 quadros amostrados a cada dois segundos, cobrindo o começo ao fim de cada vídeo; não é uma auditoria exaustiva de cada frame. O vídeo avulso é idêntico em SHA-256 ao V16 e não foi duplicado. A imagem Zephyr foi aberta. Os áudios permanecem nos originais; não houve transcrição/validação auditiva integral. Textos pequenos e falas não confirmados não viraram requisitos factuais.

Solar, AURA, Imobiliário casas e Araras foram abertos em navegador. Foram lidos DOMs e cenas disponíveis. Algumas cenas 3D mostraram fallback ou não carregaram integralmente nesse navegador; a existência do controle não prova seu funcionamento. NutriStock retornou Not Found no endereço histórico; documento de direção foi lido. Histórico recuperado por busca de trechos, sem acesso integral a todos os chats. SimFly também foi aberta no endereço exato recuperado do README, com inspeção da abertura e anatomia. Código público Solar/Aviação e HTML de casas/Araras consultados; ver `referencias/PROJETOS_SET77.md` para alcance e versões.

## Regra de verdade
`CONFIRMADO_PELO_USUARIO` é uma intenção do briefing, não prova de obra construída. `OBSERVADO` é algo visto no material. `PROPOSTA` é solução deste pacote. `PENDENTE` depende de dado ou asset não disponível. Não converter nomes sugeridos, imóveis demonstrativos ou números de vídeos em oferta real.

## Entrega ao Claude/Codex
Anexe este ZIP e cole `PROMPT_MESTRE.md`. Extraia preservando pastas. Não enviar somente o prompt e descartar as referências. Se existir repositório de TERRENOS, auditar antes de escolher stack; não substituir os projetos usados como benchmark. Sem publicação automática.
