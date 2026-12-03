# Contratos de API propostos — ainda não implementados
## Leitura pública
GET `/api/developments?vertical=condominium`: resumos publicados.
GET `/api/developments/:id`: narrativa, amenities, masterplan e revisão.
GET `/api/developments/:id/lots?status=available&minAreaM2=...`: paginação e filtros validados.
GET `/api/lots/:id`: ficha pública, status, updatedAt, version, media autorizada; sem dados de comprador.

## Interesse
POST `/api/inquiries` recebe nome, canal de retorno, developmentId, lotId opcional, scenarioId opcional, mensagem, origem/UTM, versão de aviso e chave idempotente. Validar IDs e vínculo entre empreendimento/lote/cenário no servidor; limites de tamanho, rate limit e proteção contra spam. Persistir antes de enviar ao CRM.
201 `{id,status:'received'}` prova recebimento pelo próprio sistema, não recebimento no WhatsApp. Erro recuperável retorna código e mensagem sem revelar dados internos. Não guardar PII em URL, analytics ou logs.

## Administração
GET `/api/admin/imports/:id/preview`; POST import cria rascunho; publish aplica revisão validada. PATCH `/api/admin/lots/:id` requer autorização por empreendimento e expectedVersion. 409 exige recarregar e resolver conflito. Uploads limitados em tipo/tamanho e com varredura conforme infraestrutura. Sem CSV formula injection em exportações.

## Segurança e dados
Autorização por recurso no servidor. Papéis propostos: administrador, editor de estoque, comercial, leitura. Sessão segura, CSRF quando aplicável ao método de autenticação, separação de clientes se multiempresa. Nenhuma service key em frontend. Retenção, atendimento ao titular e aviso de privacidade definidos pelo responsável antes da operação real; este documento não é aconselhamento jurídico.

## PDF
POST `/api/lots/:id/factsheet`: usa somente revisão publicada e assets autorizados. Documento traz data/revisão, caráter conceitual quando aplicável e link/QR canônico; não incluir dados de interessado no QR. Evitar buscar URLs arbitrárias fornecidas pelo cliente ao renderizar PDF.
