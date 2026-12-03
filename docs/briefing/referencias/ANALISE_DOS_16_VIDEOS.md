# Análise visual dos 16 vídeos

Método: 347 quadros amostrados a cada 2s; inspeção visual do conjunto. Sem transcrição de áudio ou validação exaustiva frame a frame. Intervalos aproximados; consultar o original para precisão. As funcionalidades abaixo são comportamentos visíveis e traduções propostas; arquitetura dos produtos de terceiros não foi verificada.

## V01 — Mapa de lotes e ficha
Original: `WhatsApp Video 2026-12-03 at 13.11.52.mp4` · 27.87s · 464×832.

- 00–06s: Visão de território vegetado com demarcações.
- 06–10s: Ficha do lote e dados de área/orientação em tela; detalhes não integralmente legíveis.
- 10–16s: Masterplan colorido, destaque de unidade e painel sobre mapa.
- 16–24s: Telas promocionais de produto unificado e uso em diferentes dispositivos.
- 24–28s: Retorno ao território e assinatura de plot mapping.

**Tradução para TERRENOS:** Camada de lotes sobre terreno + ficha e estados. Implementação proposta: geometria semântica/raycast ou SVG sobre mapa, não backend inferido.

## V02 — Área industrial e limites aéreos
Original: `WhatsApp Video 2026-12-03 at 13.12.03.mp4` · 39.12s · 464×832.

- 00–06s: Aérea industrial com perímetro e texto de área.
- 06–14s: Acesso viário e inserção territorial; proposta comercial sobre a imagem.
- 14–20s: Segundo perímetro com medida exibida na gravação.
- 20–28s: Linha de distância e nova área com contorno colorido.
- 28–39s: Outra demarcação junto à rodovia e encerramento.

**Tradução para TERRENOS:** Áreas industriais: perímetro e acessos para leitura de escala. Usar drone licenciado + overlay original ou terreno 3D; números do vídeo não são dados do projeto.

## V03 — Implantação e sobrevoo de condomínio
Original: `WhatsApp Video 2026-12-03 at 13.12.13.mp4` · 35.59s · 464×832.

- 00–10s: Sobrevoo de ruas e lotes vazios com divisões claras.
- 10–14s: Portaria em escala humana.
- 14–24s: Aérea retorna e mostra implantação com construções.
- 24–35s: Percurso pelas ruas com vistas de casas e áreas verdes.

**Tradução para TERRENOS:** Uma implantação coerente conduz portaria, ruas e construções. Criar cena mestre e poses que compartilham coordenadas.

## V04 — Mapa, painel e ficha PDF
Original: `WhatsApp Video 2026-12-03 at 13.12.30.mp4` · 71.68s · 464×832.

- 00–04s: Abertura de outro conteúdo antes da demonstração principal.
- 04–24s: Masterplan com unidades coloridas, zoom e fichas flutuantes.
- 24–36s: Tabela/painel com registros e detalhe lateral.
- 36–56s: Ficha PDF por unidade com imagens, dados, QR e mapa visíveis.
- 56–71s: Retorno ao mapa e seleção de diferentes unidades.

**Tradução para TERRENOS:** Conectar interface pública e operação: catálogo por ID, painel autorizado e PDF da revisão publicada. O vídeo não comprova sincronização real.

## V05 — Tour de interiores
Original: `WhatsApp Video 2026-12-03 at 13.13.03.mp4` · 23.94s · 464×832.

- 00–06s: Aérea de conjunto residencial e aproximação de edifícios.
- 06–18s: Percurso de interiores: living, cozinha, quartos e varanda.
- 18–24s: Chamada comercial e retorno ao conjunto; sem prova do mecanismo de renderização.

**Tradução para TERRENOS:** Tour opcional após escolher lote/casa. Pode usar panorama ou 3D verdadeiro conforme asset; distinguir os modos.

## V06 — Navegação em loteamento e casas
Original: `WhatsApp Video 2026-12-03 at 13.20.56.mp4` · 45.85s · 464×832.

- 00–12s: Vista aérea baixa com casas, lotes e relevo.
- 12–22s: Alterna perspectiva geral e percursos por unidades.
- 22–34s: Câmeras próximas de casas e ruas, carro presente na cena.
- 34–46s: Continuação por vias e retorno à aérea de referência.

**Tradução para TERRENOS:** Usar relevo e altura humana para compreender lote. Evitar navegação livre obrigatória para encontrar ficha e contato.

## V07 — Mundo navegável com carro/avatar
Original: `WhatsApp Video 2026-12-03 at 13.33.39.mp4` · 34.37s · 464×832.

- 00–06s: Carro em terceira pessoa percorre rua e portaria.
- 06–14s: Avatar em terreno e vista próxima de água; interface de customização do carro.
- 14–24s: Alterna dirigir e caminhar em áreas de passeio.
- 24–34s: Escala sobe ao masterplan e território, com nuvens/encerramento.

**Tradução para TERRENOS:** Avatar/carro são expansão P3. Priorizar compreensão e retorno à seleção; a gravação não fornece física ou engine.

## V08 — POIs, lotes e exploração
Original: `WhatsApp Video 2026-12-03 at 13.33.58.mp4` · 42.78s · 464×832.

- 00–10s: Avatar próximo de playground/piscina e equipamentos.
- 10–18s: Aérea com marcadores de lotes e POIs; seleção abre painel.
- 18–28s: Customização/visualização de carro e deslocamento à portaria.
- 28–36s: Avatar caminha em lote e código de unidade aparece.
- 36–43s: Retorno ao masterplan e aos espaços comuns.

**Tradução para TERRENOS:** POIs de lazer e lotes com contexto. Propor ícones só no modo explorar, sem sobrecarregar o filme.

## V09 — Tabela de vendas espacial
Original: `WhatsApp Video 2026-12-03 at 13.34.18.mp4` · 51.64s · 464×832.

- 00–22s: Mapa com estoque colorido e filtros laterais, zoom entre escalas.
- 22–36s: Aproximação ao lote, destaque e representação de casa.
- 36–52s: Retorno à implantação e agrupamento de unidades. Claim sobre IA é texto promocional; não há prova de funcionamento interno.

**Tradução para TERRENOS:** Construir estoque com fonte oficial e visualização progressiva. Não prometer IA apenas porque aparece num anúncio.

## V10 — Masterplan e contexto territorial
Original: `WhatsApp Video 2026-12-03 at 13.34.33.mp4` · 55.42s · 464×832.

- 00–12s: Masterplan residencial e equipamentos de lazer.
- 12–28s: Aproximação à altura da rua e fachadas, mantendo contexto.
- 28–42s: Mapa territorial com marcações/círculos sobre entorno.
- 42–55s: Retorno às áreas de lazer e conjunto; tela final NAVIGO visível.

**Tradução para TERRENOS:** Continuidade territorial: aéreo, rua e entorno pertencem ao mesmo empreendimento. Registrar fontes de mapa e direitos.

## V11 — Loteamento interativo, panoramas e estoque
Original: `WhatsApp Video 2026-12-03 at 13.35.35.mp4` · 142.51s · 464×832.

- 00–24s: Demonstração comentada de masterplan e seleção de unidade.
- 24–46s: Ficha sobre mapa e panorama de lote.
- 46–64s: Navegação por panoramas de áreas comuns/equipamentos.
- 64–80s: Campos da ficha, mapa de localização e masterplan.
- 80–96s: Trecho sobre planilha/estoque e formulário aparece em legendas; integração interna não foi auditada.
- 96–114s: Panorama de piscina/área comum e descrição comercial.
- 114–142s: Troca entre masterplan, lote, quadras e galerias de áreas comuns.

**Tradução para TERRENOS:** Integrar masterplan, ficha, panorama e área comum em uma jornada. Legendas visíveis não substituem áudio integral nem prova de integração.

## V12 — Layout vivo e disponibilidade
Original: `WhatsApp Video 2026-12-03 at 13.35.49.mp4` · 35.90s · 464×832.

- 00–12s: Contraste promocional entre PDFs estáticos e layout interativo.
- 12–28s: Masterplan seleciona unidades, muda perspectiva e mostra status.
- 28–36s: Tela de projetos como prova comercial; dados não pertencem ao Terrenos.

**Tradução para TERRENOS:** Disponibilidade como utilidade central; PDF permanece material complementar. Não copiar a retórica/identidade do fornecedor.

## V13 — Site 3D e planta isolada
Original: `WhatsApp Video 2026-12-03 at 13.35.55.mp4` · 13.88s · 464×832.

- 00–08s: Site 3D em notebook com câmera aproximando maquete.
- 08–14s: Planta/unidade isolada em fundo escuro; mudança entre conjunto e detalhe.

**Tradução para TERRENOS:** Passagem de empreendimento para unidade/planta, sem perder seleção ou escala.

## V14 — Editorial imobiliário minimalista
Original: `WhatsApp Video 2026-12-03 at 13.36.04.mp4` · 31.40s · 464×832.

- 00–10s: Site branco/editorial, grandes títulos e composição arquitetônica.
- 10–22s: Alternância de implantação, espaços e fotos com respiro.
- 22–31s: Planta, detalhes de materiais e tipografia; filmagem de tela não prova scroll técnico.

**Tradução para TERRENOS:** Respiro editorial, tipografia e alternância de densidade. Não transformar clean em conteúdo ausente.

## V15 — Terreno para construção
Original: `WhatsApp Video 2026-12-03 at 13.36.09.mp4` · 12.92s · 464×832.

- 00–04s: Lote demarcado em perspectiva.
- 04–08s: Casa e conjunto residencial como transformação/visualização.
- 08–13s: Interior e terraço. A continuidade é cinematográfica; mecanismo técnico não verificável.

**Tradução para TERRENOS:** Terreno vazio → cenário construtivo no mesmo lote. Validar footprint; cenário conceitual não é aprovação urbanística.

## V16 — Paisagem e composição cinematográfica
Original: `WhatsApp Video 2026-12-03 at 13.36.15.mp4` · 28.43s · 832×464.

- 00–06s: Layout escuro THE NIGHT SHIFT com paisagem em quadro e títulos.
- 06–18s: Paisagem full-bleed de água/montanhas/casas, títulos MIDNIGHT SUN/INTO THE SOUND.
- 18–24s: Retorno a layout editorial escuro com mídia menor.
- 24–29s: Retoma paisagem de tela ampla. Não inferir tecnologia ou controle de scroll pela gravação.

**Tradução para TERRENOS:** Hero espacial com paisagem e transição de composição; manter texto HTML legível e variação mobile.

## Imagem Zephyr
Composição com título serifado à esquerda, objeto arquitetônico à direita, fundo mineral e interior quente. Ver direção de arte. Selo Premium e moldura pertencem à galeria exibida, não ao produto a implementar.

## Duplicidade
Vídeo avulso 13.36.15(1).mp4 tem SHA-256 idêntico ao original V16 13.36.15.mp4 do ZIP. Preservado uma vez. ZIP não contém código, HTML, GLB ou plantas.
