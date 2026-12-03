# Estados e comportamento
## Jornada
`boot → ready → cinematic → enteringExplore → explore → leavingExplore → cinematic`.
Boot com poster/HTML, progresso de recursos reais, timeout e “Continuar”. Não inventar percentuais. Erro da cena oferece mapa/lista sem 3D.
Ao entrar em explore: salvar progresso e pose; interromper timeline de câmera; transição atômica; ativar orbit apenas ao concluir. Ao sair: desativar orbit antes de devolver câmera. Cancelamento e resize não deixam dois controladores ativos.

## Unidade
`idle → hovered/focused → selected → detail → constructionPreview → tour`.
Hover não altera seleção confirmada. Touch não exige hover. ESC volta um nível; fechar modal retorna foco ao gatilho; voltar mantém lote. Só materiais e contornos associados ao ID mudam; mesh invisível não intercepta seleção.

## Dados
`loading → fresh | empty | error | stale`.
Loading nunca vira vazio automaticamente. Empty é resposta válida com zero unidades. Stale mostra última revisão e opção de atualizar; não afirma disponibilidade atual.

## Interesse
`editing → validating → submitting → saved | error`.
Demo usa `preparedLocally`, com texto explícito. WhatsApp usa `messagePrepared`/`linkOpened`; não medir como lead salvo ou venda. Retry reaproveita chave idempotente.

## Estoque (operação real futura)
`available → held → reserved → sold`; `unavailable` pode bloquear comercialização.
Hold é opcional e autorizado pelo servidor, com expiração e responsável. Solicitar interesse não cria hold. Servidor recebe expectedVersion, inicia transação, valida status/expiração, atualiza condicionalmente e incrementa versão. Corrida concorrente: uma operação vence, a outra recebe 409 e atualiza UI. Reabrir lote por back não revive estoque antigo. Venda/cancelamento exige papel autorizado e trilha de auditoria.

## Dispositivo
`full → balanced → static` conforme capacidade medida e perda de contexto. Não decidir só por user-agent. `prefers-reduced-motion` remove viagem longa e mantém fotos/mapa/lista/ações. Falha WebGL preserva seleção por ID. Restaurar contexto recria recursos sem duplicar listeners ou perder formulário.
