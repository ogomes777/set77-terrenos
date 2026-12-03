# Requisitos e rastreabilidade
Fases: P0 base demonstrável; P1 experiência espacial completa; P2 operação comercial; P3 extensões.

| ID | Recurso | Fonte | Fase | Critério de aceite |
|---|---|---|---|---|
| R01 | Quatro vertentes navegáveis | Briefing recuperado | P0 | Cada uma tem identidade e conteúdo pertinentes |
| R02 | Condomínio com estrutura integral do briefing | Briefing | P0/P1 | Equipamentos listados, POIs e implantação consistentes |
| R03 | Três casas no cenário conceitual | Briefing | P1 | Três IDs de edificação, sem ocupar outros lotes por engano |
| R04 | Lotes demarcados selecionáveis | Briefing + V01/V04 | P0 | Clique, toque e lista acessível abrem a mesma unidade |
| R05 | Ficha de lote | V01/V11 | P0 | Código, quadra, área/status se conhecidos e fonte da revisão |
| R06 | Filtros por vertente/área/status | V01/V09, proposta | P0 | Combinações funcionam; vazio permite limpar filtros |
| R07 | Construção possível no lote | Briefing + V15 | P1 | Mantém implantação e distingue cenário de projeto aprovado |
| R08 | Tour/panorama | V05/V11 | P1 | Entrada opcional, orientação e retorno previsíveis |
| R09 | Modo guiado e exploração | Solar/SimFly, V06–10 | P1 | Câmera tem apenas um controlador ativo |
| R10 | Link de lote e favoritos | V01, proposta | P0 | Reabrir URL recupera lote; favorito local não é reserva |
| R11 | Comparar até 3 lotes | Proposta | P1 | Mesmos campos, ausências explícitas, remover fácil |
| R12 | Interesse contextual | Briefing comercial + V11 | P0/P2 | Demo gera resumo; produção registra lead só após sucesso servidor |
| R13 | Ficha PDF | V04 36–54s | P2 | Lote/revisão/data corretos; QR abre link canônico |
| R14 | Painel de disponibilidade | V04 24–36s; V11 80–94s | P2 | Alteração autorizada, auditada, visível no público |
| R15 | Importação de estoque | V11 descrição visual | P2 | Prévia, validação, diff, erros por linha e confirmação |
| R16 | Avatar/carro | V07/V08 | P3 | Só após percurso comercial estável, sem física pesada obrigatória |
| R17 | IA assistiva | Claim visual V09 | P3 | Opcional; nunca inventa preço, documento ou disponibilidade |
| R18 | Dia/noite | AURA, proposta | P1 | Mesmo mundo, luz muda com controle acessível |
| R19 | Lista sem 3D | Engenharia | P0 | Completa interesse com WebGL ausente |
| R20 | CMS/editorial | Proposta | P2 | Rascunho/revisão/publicação separadas |

## Equipamentos do condomínio
Agrupar para apresentar sem poluir: chegada/segurança; esportes (society, futsal, vôlei, beach tênis); água (2 piscinas olímpicas + infantil); encontros (festas); bem-estar (academia); infância (playground); cotidiano (3 conveniências 24h). “Olímpica” é intenção do usuário; medidas físicas não foram fornecidas nem verificadas. Não desenhar piscinas de tamanho arbitrário e declará-las homologadas.

## Ficha e estados
Não mostrar campo desconhecido como zero. Preço ausente: “Condições sob consulta”, somente no contexto real se essa for a regra comercial. Demo: “Valor não definido — estudo conceitual”. Área demo identifica unidade fictícia. Disponível/reservado/vendido/indisponível/desatualizado precisam de texto; não apenas cor.

## Conversão
CTA persistente discreto ao selecionar lote: “Conversar sobre este lote”. Resumo preserva empreendimento, vertente, unidade, cenário escolhido e link. WhatsApp abre mensagem preparada quando houver número configurado; não envia automaticamente. Formulário tem loading, validação, retry e confirmação do servidor. Captura não é reserva. Agenda externa só aparece se configurada e testada.
