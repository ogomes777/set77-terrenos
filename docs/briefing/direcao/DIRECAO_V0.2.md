# Direção v0.2: quatro vertentes navegáveis

Data: 03/12/2026. Corrige o escopo depois da devolutiva sobre a v0.1.0.

**Decisão:** as quatro vertentes têm jornada própria e navegável. Natureza, industrial e grandes áreas deixam de ser páginas “em estudo”. Cada uma é um estudo conceitual com terrenos selecionáveis, implantação revelada, troca de cenário, exploração livre e atendimento com contexto.

Fundamentos: `referencias/ANALISE_DE_MOVIMENTO_V0.2.md`, `STORYBOARD.md` e `DIRECAO_DE_ARTE.md`.

## Princípios comuns

1. **Uma geografia por vertente,** atravessada do começo ao fim pela mesma câmera. O terreno escolhido é o mesmo na seleção, na implantação, na aproximação e na entrada.
2. **Revelação em quatro tempos** (V15):
   - contorno do terreno;
   - envelope e arame da construção, desenhados de baixo para cima;
   - volume com materiais;
   - corte com planta.

   A volta é simétrica. O objeto não muda: a casa vista de fora é a mesma da planta e do interior.
3. **Isolar o escolhido** (V13): o entorno ganha névoa e perde saturação nos planos próximos. As janelas acendem (Zephyr).
4. **Texto sincronizado ao que aparece.** Cada cena tem:
   - um sobretítulo;
   - um título com trecho em itálico;
   - no máximo duas linhas de apoio;
   - ações contextuais.

   O aviso conceitual é curto e fica junto do conteúdo a que se refere.
5. **A câmera cinematográfica entrega o controle** ao explorar e ao fazer o tour, e devolve na mesma pose e rolagem.
6. **Medidas e áreas só do estudo,** com o rótulo “estudo ilustrativo”:
   - nenhuma distância real, orientação solar, zoneamento, produtividade, recurso hídrico, licença ou capacidade construtiva é afirmada;
   - área em m² e, a partir de 1 ha, em hectares (1 ha = 10.000 m²);
   - alqueire nunca é convertido sem fator documentado.
7. **Composição de celular própria:** cena em cima, texto embaixo, controles ao alcance do polegar. Nenhum painel cobre o assunto.

## Núcleo

- **Estudo.** O núcleo trabalha com o estudo, que pode ser de dois tipos:
  - **condomínio** (`Masterplan`): mantém quadras, ruas, equipamentos e recuos;
  - **terreno livre** (`LandStudy`): perfil de relevo, estradas, água, setores e terrenos com ponto de implantação.
- **Terrenos.** Em todas as camadas, o terreno é identificado pelo mesmo ID. A quadra é opcional: área industrial e grande propriedade não dependem de quadra/lote.
- **Jornada por vertente.** Cada vertente tem a sua jornada (`JOURNEYS[vertical]`), com:
  - a tabela de cenas e suas faixas;
  - quais cenas permitem seleção;
  - a faixa de construção e a faixa de corte.
- **Mundo por vertente.** O runtime continua com um único dono da câmera e recebe um kit de mundo por vertente, que fornece:
  - etapas de carregamento;
  - construção da cena;
  - seleção por ID;
  - poses-chave da câmera;
  - pose de exploração e limites;
  - marcadores;
  - paradas do tour.
- **Contexto do interesse:**
  - vertente;
  - estudo;
  - ID do terreno;
  - cenário escolhido;
  - link de retomada (`?terreno=…&cenario=…`).

  Sem canal configurado, a tela continua dizendo que nada foi enviado.

## Condomínio

**Percurso:** território → chegada → portaria → lazer → masterplan → quadra → lote → implantação → casa → interior → atendimento.

**Cenas:** as oito da v0.1 continuam.

**O que evolui:**
- A maquete passa a ter acabamento:
  - céu com nuvens e serra em camadas de profundidade;
  - árvores de várias espécies;
  - chão com microdetalhe;
  - casas com esquadrias, beirais e luz interna.
- A implantação é revelada pelo arame.
- Cada equipamento do programa é conferido na geometria, no texto e na experiência:
  - portaria;
  - society, futsal, vôlei e beach tênis;
  - playground;
  - duas piscinas olímpicas e uma infantil;
  - espaço de festas.

  Todos são marcados como estudo, não como infraestrutura real.

## Natureza e serras

**Percurso:** paisagem → horizonte → acesso → terreno → relevo → ponto de implantação → construção → varanda/interior → vista → atendimento.

| Cena | Câmera | Texto e ação |
|---|---|---|
| Paisagem | Aérea alta pelo vale, serra em camadas, névoa baixa | “Antes do terreno, *a paisagem.*” |
| Horizonte | Altura humana na crista, olhando as serras distantes | Pausa. A arquitetura vem depois. |
| Acesso | Segue a estrada de terra que sobe a encosta; a rota se desenha até os terrenos | Traçado ilustrativo |
| Terrenos | Oblíqua alta sobre cinco terrenos na encosta, número flutuando sobre cada um | Lista com área; seleção no 3D, mapa e lista |
| Relevo | Lateral baixa sobre o terreno escolhido; curvas de nível desenhadas sobre ele | Curvas do relevo conceitual, não de levantamento |
| Implantação | O platô aparece, o arame sobe, o volume se completa | Chalé ou casa de fazenda |
| Varanda | Da varanda para o horizonte; corte revela a planta | Tour: fachada, planta, estar, varanda |
| Conversar | A câmera recua e mostra a casa pequena na paisagem | Contexto do interesse |

**Tipologias:**
- **Chalé de encosta:** telhado de duas águas inclinado, varanda em balanço, madeira, pedra e lareira.
- **Casa de fazenda:** térrea em L, telhado de quatro águas com telha cerâmica, varanda contínua com pilares de madeira.

**Fora desta vertente:** ruas de condomínio, quadras e equipamentos. Seguindo a ideia de Pedro Masson para regiões serranas, o terreno e o horizonte são os protagonistas.

## Áreas industriais

**Percurso:** contexto territorial → acesso → frente → perímetro → implantação → galpão/instalação → circulação → visão geral → atendimento.

| Cena | Câmera | Texto e ação |
|---|---|---|
| Contexto | Aérea alta sobre planície, rodovia e núcleo urbano genérico ao fundo | Nenhuma distância real |
| Acesso | Desce até a rodovia; a rota tracejada vai da via até o portão | Acesso ilustrativo |
| Frente | Ao longo da via de frente, medida da testada contando | Medida do estudo |
| Perímetro | Aérea; o polígono cresce do centro, o nome aparece no chão, as bordas mostram medidas (V02) | Quatro áreas selecionáveis |
| Implantação | Arame → galpão com docas, pátio e estacionamento | Galpão logístico, galpão com administrativo ou dois módulos |
| Circulação | Baixa, acompanhando caminhões até as docas | Fluxos de caminhões, carros e pedestres separados (hipótese) |
| Visão geral | Aérea ao entardecer, luz acesa | Tour: fachada, docas, interior, pátio |
| Conversar | Contexto do interesse | Zoneamento, infraestrutura e capacidade marcados como hipótese |

## Grandes áreas

**Percurso:** vista territorial → limites → setores → acesso → implantação principal → arquitetura → entorno → atendimento.

| Cena | Câmera | Texto e ação |
|---|---|---|
| Vista territorial | Muito alta, colinas, rio, matas; três propriedades | Escala |
| Limites | O perímetro se percorre e a área em hectares conta | Três propriedades selecionáveis |
| Setores | Setorização ilustrativa no chão: sede, pasto, mata, lago, apoio | Usos ilustrativos, sem produtividade nem licença |
| Acesso | Pela estrada interna, da porteira até a sede | Traçado ilustrativo |
| Implantação | Arame → mansão, casa de fazenda ou sede organizada como fazenda | Troca de cenário |
| Arquitetura | Fachada próxima, corte e planta | Tour: fachada, planta, estar, varanda |
| Entorno | Baixa sobre o pasto até o lago; a casa pequena na paisagem | O terreno volta a ser protagonista |
| Conversar | Contexto do interesse | |

**Diferença em relação à natureza:** as duas vertentes podem compartilhar a casa de fazenda, mas com ênfases diferentes. Na natureza, a ênfase é a experiência da paisagem; nas grandes áreas, a escala e a organização da propriedade.

## Desempenho

- Uma malha por material em cada construção.
- Árvores instanciadas por espécie.
- Terreno com detalhe só perto do estudo.
- Render sob demanda e qualidade adaptativa, como na v0.1.
- Um único mundo carregado por página, liberado ao sair.
- Sem WebGL: pôsteres renderizados das cenas reais, servidos em `public/posters`, com mapa 2D e lista.
