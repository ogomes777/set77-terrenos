# Estoque e dados

## Entradas
Ler arquitetura/API.md e arquitetura/domain.ts.

## Procedimento
Implementar validação por recurso, revisão de estoque, idempotência de leads e auditoria. Definir import preview/publish e conflitos. Persistir lead antes de notificar CRM.

## Saída e handoff
API testada, migrations reais do stack escolhido e casos de concorrência.
Informar requisito, decisão, arquivos, evidência, testes e próxima dependência.

## Limite
Não expor dados internos no DTO público nem simular banco com localStorage em produção.
