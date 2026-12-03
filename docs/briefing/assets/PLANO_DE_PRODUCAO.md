# Produção dos assets necessários
## O que os anexos realmente contêm
Gravações de telas de referências, imagem de uma galeria e vídeos promocionais demonstrando recursos. Não contêm o modelo 3D navegável, malha de lotes, código dos produtos mostrados, plantas oficiais ou direitos de uso para publicar suas cenas como se fossem TERRENOS. Manter originais no acervo de estudo; não colocá-los como hero final.

## Inventário de produção
| Asset | Entrada necessária | Saída | Prioridade |
|---|---|---|---|
| Masterplan | Planta vetorial/levantamento ou layout conceitual declarado | GLB por setores + mapa de IDs + preview | P0 |
| Terreno | Topografia/CRS/origem | Mesh e LOD alinhados a lotes | P1 |
| Três casas | Plantas e geometria coerentes | 3 edifícios com escala/materialidade consistentes | P1 |
| Equipamentos | Lista do briefing e implantação | Portaria, quadras, piscinas, festas, academia, lojas | P1 |
| Hero | Cena mestre e câmera aprovada | Poster AVIF/WebP + vídeo curto desktop/mobile | P1 |
| Interiores | Planta das tipologias | GLB otimizado ou panoramas de câmeras fixas | P1 |
| Ambiente | Texturas/vegetação licenciadas | Atlas/KTX2, instancing e áudio opcional | P1 |
| Mapas/fichas | Dados oficiais publicados | GeoJSON, SVG e PDF | P2 |

## Pipeline
Planta → blockout métrico → validação de vias/lotes → câmeras → materiais/luz → renders de teste → otimização/export → comparação no navegador. Não começar por imagens bonitas desconectadas da geometria.

## Manifesto de asset
Para cada arquivo: id, caminho, tipo, dimensões, peso, origem, autor, licença, versão, hash, status (study/approved/production), uso permitido, câmera/orientação, aspecto desktop/mobile. Ausência de licença bloqueia seu uso público, não a documentação.

## Brief para artista 3D
Criar um condomínio conceitual brasileiro de alto padrão em paisagem vegetada, com circulação legível e três casas existentes no cenário. Reservar espaço aos equipamentos do briefing sem inventar medidas homologadas. Entregar terreno e vias separados; lotes com IDs persistentes; edifícios e áreas comuns por grupos; pivôs e origem documentados; unidade métrica; UVs corretas; materiais PBR; texturas com orçamento; níveis de detalhe e colisão simplificada.

## Câmeras de homologação
C01 aérea total; C02 portaria; C03 lazer; C04 masterplan selecionando um lote; C05 mesmo lote com construção; C06 fachada; C07 interior. Todas usam mesma geometria e orientação. A regra aprendida no AURA: conferir vãos, orientação, mobiliário fixo e paisagem em conjunto. Comparar sobreposição 50% com a câmera-base; não aprovar só por beleza.

## Prompt visual de estudo (não asset executivo)
“Visualização arquitetônica conceitual de condomínio brasileiro em relevo suave vegetado, composição editorial com campo negativo para headline, arquitetura contemporânea de concreto claro, vidro e madeira, iluminação natural suave com interiores âmbar, escala coerente de ruas e edifícios, câmera aérea oblíqua, três casas no cenário e demais lotes demarcados, sem textos, sem logos, sem números de lote inventados, sem marcas de terceiros.”
Gerar só após layout-base aprovado; preservar geometria de referência. Uma imagem não permite derivar planta ou confirmar viabilidade.
