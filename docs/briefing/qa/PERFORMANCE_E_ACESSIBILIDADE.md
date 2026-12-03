# Orçamentos propostos e verificação
Os números abaixo são metas de engenharia para o projeto, não resultados já medidos.

| Indicador | Meta inicial | Condição |
|---|---|---|
| LCP | <=2,5s | Conteúdo editorial em dispositivo/rede definidos |
| INP | <=200ms | Confirmar em campo quando houver tráfego |
| CLS | <=0,1 | Fontes/imagens/slots com tamanho reservado |
| Render | 60fps desejados, piso estável de 30fps | Perfil balanced em aparelho intermediário real |
| Poster hero | até 350KB mobile; 600KB desktop | Ajustar se qualidade exigir e justificar |
| JS inicial | até 250KB gzip, excluindo 3D lazy | Verificar bundle real, não presumir |
| Cena inicial | até 8MB transferidos sob demanda | Streaming por setor |
| DPR | 1–1,5 balanced; até 2 high | Ajuste por medição de frame time |
| Draw calls | alvo <=150 na vista principal | Confirmar renderer.info |

## Como evitar os problemas já relatados no Solar
Não disparar explosões/globo e carregar cenas simultâneas sem descarte. Não ligar dimensões de todo cenário a rerenders globais. Não manter loops invisíveis. Não recalcular sombra ou geometria de vegetação em todo frame. Uma trilha de energia/câmera tem dono único; transform local/world e offset são conferidos nas junções.

## Medição
Registrar aparelho, navegador, viewport, versão, rede, cache quente/frio, FPS mediano/p95 frame time, memória disponível e long tasks. Fazer ida e volta completa por três ciclos para detectar acúmulo. Comparar baseline e alteração no mesmo cenário. Testar perda WebGL e aba em segundo plano. Performance sem dispositivo real permanece pendente.

## Acesso
HTML com headings e landmarks; skip link; botões nativos; foco visível; contraste suficiente; mapa com lista equivalente. Toda seleção por mouse funciona por teclado e toque. Controles não dependem de hover. Modais preservam foco/ESC/retorno. Reduced-motion elimina viagem longa e paralaxe; conteúdo segue legível. Sem áudio automático. Panoramas têm alternativa em galeria/lista. Labels não ficam escondidos até animação acabar. Não prometer compatibilidade com todos os dispositivos.
