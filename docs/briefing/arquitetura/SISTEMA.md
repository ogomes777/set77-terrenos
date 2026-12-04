# Arquitetura de implementação proposta
## Primeiro passo
Inventariar repositório de TERRENOS, lockfile, deploy, assets e componentes existentes. Este ZIP não contém tal repositório. Se novo: React/TypeScript, renderização de HTML no servidor ou geração estática para conteúdo/SEO; Next é candidato, não imposição. Reutilizar stack existente se atender os contratos. Fixar versões no lockfile após conferir documentação oficial. Não transplantar versões de package.json histórico.

## Módulos e ownership
| Módulo | Responsabilidade | Não deve fazer |
|---|---|---|
| EditorialShell | Headings, navegação, conteúdo e CTA | Renderizar mundo a cada scroll |
| JourneyDirector | Progresso, cena, pose e transições | Gerenciar estoque/preços |
| SpatialRuntime | Renderer, câmera, meshes e raycast | Ser fonte oficial do cadastro |
| PropertyRepository | Carregar detalhes e revisão | Conhecer materiais Three.js |
| InventoryAdapter | Estoque oficial e stale state | Aceitar reserva só no cliente |
| SelectionStore | IDs selecionados e favoritos | Persistir dados pessoais desnecessários |
| InquiryService | Validar e registrar interesse | Dizer sucesso sem resposta servidor |
| Admin | Importação, revisão e publicação | Expor credenciais ao bundle |

## Organização de arquivos sugerida
`src/app` rotas; `src/features/journey` diretor; `src/features/masterplan` mapa/lista; `src/features/lots` ficha/compare; `src/features/inquiry` formulário; `src/spatial` cenas; `src/domain` contratos; `src/adapters` rede/demo; `public/media` assets versionados. `data/demo` separado de produção. Pastas são proposta, não árvore já criada.

## Renderização
Um canvas ativo para a jornada e exploração principal, ou runtimes mutuamente exclusivos com descarte comprovado. Evitar canvas por card. Separar dados de domínio de objetos GPU. Instanciar vegetação repetida; culling; LOD; KTX2 e GLB comprimidos quando pipeline suportar. Presets de câmera ficam em dados, não espalhados por handlers.

## State e render loop
Scroll atualiza valores mutáveis da cena via requestAnimationFrame, sem setState global em todo frame. React cuida de UI e transições discretas. Uma propriedade animada tem um dono. Não usar GSAP, Framer e outro smooth-scroll para disputar a câmera. Lenis opcional: só introduzir após verificar benefício e sincronização.

## Rotas propostas
`/` landing contínua: condomínio, natureza e serras, áreas industriais e grandes áreas na mesma página, em sequência, cada uma com âncora `#<slug>`; `/terrenos/[vertente]` redireciona para essa âncora; `/empreendimentos/[slug]` história; `/empreendimentos/[slug]/[segmento]/[id]` detalhe (segmento da vertente: `lotes` só no condomínio; `terrenos`, `areas` e `propriedades` nas outras); `/admin` protegido. Deep link contém IDs, nunca nome/telefone do lead. Dados de marketing não precisam de autenticação; edição e dados pessoais sempre protegidos no servidor.

## Geometria e geografia
Fonte pode ser GeoJSON georreferenciado ou malha de projeto. Converter para coordenadas locais métricas com origem e CRS registrados; não usar latitude como unidade de cena. Nome de mesh pode referenciar lote, mas identidade vem de mapa externo estável. Polígonos e limites visuais precisam ser consistentes com levantamento, não só aproximados por IA.

## Dados e revisão
DTO público exclui compradores, documentos e dados internos. Publicar snapshot com version/updatedAt; atualizar ao entrar em exploração e ao preparar interesse. Indicar stale se rede falhar. Backend valida status novamente; não tratar cache como estoque definitivo. Webhook/CRM usa outbox, retry com backoff e idempotência. Falha do CRM não perde lead já salvo.

## Hospedagem e operações
Escolher provedor após inventário. Vídeos/imagens em storage/CDN com cache por hash; API com cache curto e política coerente para status; segredos no servidor. Prévia isolada, logs sem dados pessoais, rollback de versão. Publicar somente após solicitação do usuário e evidência de QA.
