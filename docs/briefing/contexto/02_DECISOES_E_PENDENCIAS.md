# Decisões de arquitetura propostas
| ID | Decisão | Razão | Verificação |
|---|---|---|---|
| D01 | Um masterplan canônico por empreendimento | Alinhar cinema, mapa, lote e tour | Todas as vistas usam os mesmos IDs e coordenadas |
| D02 | HTML e catálogo utilizáveis sem WebGL | Conversão e acesso permanecem | Desligar WebGL e completar seleção/contato |
| D03 | Modo cinema e explorar separados por estado | Evitar disputa scroll/orbit | Entrar e sair preserva ponto da jornada |
| D04 | Ficha de lote em rota compartilhável | Preservar contexto comercial | Abrir link direto e voltar ao masterplan |
| D05 | Estoque oficial no backend | Sem venda baseada em cor local | Alteração concorrente gera conflito e atualização |
| D06 | Geometria demonstrativa identificada | Avançar sem inventar planta real | Indicador de conceito visível nas vistas |
| D07 | Uma fatia completa antes das demais vertentes | Provar qualidade e engenharia | Executar jornada do condomínio sem botões vazios |

## Pendências que não impedem protótipo
Nome, domínio, telefone e estoque reais: usar configurações vazias e dados demo. Contato demo produz resumo copiável, sem dizer enviado. Assets finais: blockout técnico distinto de material aprovado.

## Pendências que impedem oferta pública fiel
Planta/levantamento com fonte e revisão; fotos/renders autorizados; disponibilidade e preços; contato responsável; responsável por atualizações; marca; documentação aplicável ao empreendimento real. Não inventar esses dados para terminar um build.

## Escopo de entrega
Pacote atual: documentação + referências + visualizador offline. Próxima implementação: base local com narrativa e interação. Não há site final publicado nem promessa de equivalência 1:1 com vídeos de fornecedores.
