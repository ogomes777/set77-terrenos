# Análise de movimento: referências para a v0.2

Data: 03/12/2026. Feita pelo Claude Code (sessão em nuvem) depois da devolutiva sobre a v0.1.0.
Este documento complementa `ANALISE_DOS_16_VIDEOS.md` e `PROJETOS_SET77.md`, que continuam válidos.

## Como foi feita (o que vale como prova)

Cada observação vem marcada com o seu tipo:

| Tipo | O que significa nesta rodada |
|---|---|
| **[amostrado 1 qps]** | Os 16 vídeos foram percorridos do início ao fim, a 1 quadro por segundo (V11 a 0,5 qps), com carimbo de tempo. Isso cobre a duração inteira por amostragem. Não é assistir ao movimento contínuo. |
| **[quadro a quadro]** | Janelas densas, de 3 a 8 quadros por segundo, em oito transições: V02 0–8 s, V03 0–14 s, V05 4–9 s, V06 13–25 s, V10 22–30 s, V13 5–11 s, V15 2–8 s e V16 2–7 s. Dentro da janela, cada quadro foi inspecionado. |
| **[testado]** | Sites SET77 abertos no Chromium headless com WebGL por software (SwiftShader), em desktop 1440×900 e iPhone 13. Cada página foi rolada em 11 posições, com 1,3 s de espera por posição. Foram registrados HTTP, título, canvases, fontes e console. Nenhum botão nem formulário foi acionado. |
| **[DOM]** | Títulos, ids e fontes lidos do DOM renderizado. Não é leitura de código-fonte. |
| **[código lido]** | Só o que `PROJETOS_SET77.md` já registra, da rodada anterior. Nenhum repositório SET77 foi relido agora. |

**O que não foi feito:**
- O áudio não foi ouvido. As falas citadas são legendas embutidas no vídeo, lidas nos quadros.
- Nenhum vídeo foi assistido em tempo real com som.
- Os quadros, folhas de contato e capturas dos sites estão no scratchpad da sessão e não entram no repositório, por serem mídia de terceiros.

## Leitura por sequência

Cada linha segue a mesma ordem:
1. composição;
2. câmera e relação com a rolagem;
3. como entram arquitetura, texto e interface;
4. luz, material e profundidade;
5. transição;
6. interação e retorno;
7. aplicação no TERRENOS.

### V15: do terreno vazio à casa, e da casa à planta [quadro a quadro 8 qps, 2–8 s]

1. **Composição.** Laptop centrado. Na tela, uma vista aérea oblíqua de um lote costeiro vazio, com contorno laranja fino e a etiqueta de área no centro. O mar ocupa o terço superior.
2. **Câmera.**
   - 2,0–2,9 s: avanço lento.
   - 3,0–3,25 s: desce da aérea para a altura dos olhos em cerca de 250 ms. O horizonte entra e o contorno continua no chão, em perspectiva.
   - 3,25–4,1 s: câmera parada enquanto a casa se desenha.
   - 5,4–5,6 s: sobe e gira até a vista de cima.
   - 6,5–7,0 s: volta à oblíqua.
   - 7,1–7,9 s: retorna à fachada frontal.
3. **Arquitetura.**
   - Linhas brancas finas sobem do contorno: primeiro as verticais (pilares), depois lajes e cobertura.
   - Em 4,25 s, um único quadro funde o arame com o sólido.
   - Na planta, a cobertura some e os cômodos com mobília aparecem.
   - Depois os pavimentos se afastam (vista explodida) e voltam a se juntar.
   - Não há texto sobre a cena.
4. **Luz.** Luz diurna difusa, materiais claros com madeira e vidro, piscina azul no fundo, um carro vermelho como escala.
5. **Transição.** Cada etapa sai da geometria da anterior: contorno → arame → sólido → corte → explodida → sólido. É sempre a mesma casa.
6. **Interação.** Não há interação visível (vídeo de vitrine).
7. **TERRENOS.**
   - É a revelação de implantação que vale para as quatro vertentes: o contorno do terreno escolhido vira arame da construção, o arame vira volume, o volume vira corte com planta.
   - A geometria se mantém: o mesmo objeto `HouseBuild` cresce, corta e volta.
   - Nada de troca de modelo entre etapas.

### V13: isolar o lote escolhido [quadro a quadro 6 qps, 5–11 s]

1. **Composição.** Crepúsculo rosado, mata escura e seis casas dos dois lados de uma rua privada. A frase, centrada no alto, é curta: “Six houses on a private lane…”.
2. **Câmera.**
   - 5,0–6,5 s: parada, enquanto um cartão pequeno pula de casa em casa.
   - 6,8 s: a frase some.
   - 7–8,8 s: avança, desce e gira até uma casa.
3. **Destaque.** O lote escolhido ganha um tom amarelo-oliva. Os outros ficam neutros.
4. **Luz.** Baixa, quente, com interiores acesos. A profundidade vem da mata em silhueta.
5. **Transição.**
   - 9,0–9,4 s: o entorno escurece até azul-marinho.
   - Os outros lotes desaparecem.
   - Fica só o lote escolhido, flutuando e já sem cobertura, com a planta mobiliada.
6. **Interação.** O cartão acompanha a casa sob o cursor.
7. **TERRENOS.**
   - Na passagem “escolher → imaginar”, o entorno recua (névoa e saturação baixa) e o terreno escolhido fica sozinho em foco.
   - Em seguida, o corte da casa.
   - É a mesma lógica do `CUTAWAY_RANGE`, com o entorno recuando antes.

### V02: área industrial, perímetro e acesso [quadro a quadro 4 qps, 0–8 s]

1. **Composição.** Drone oblíquo sobre gleba plana, colada a uma rodovia. Morros ao fundo.
2. **Câmera.** Avanço contínuo e lento, sem cortes até 6,3 s.
3. **Polígono e texto.**
   - 2,0–2,75 s: o polígono translúcido cresce a partir de um retângulo pequeno no centro.
   - 2,75–3,25 s: o nome da área aparece impresso no chão, em perspectiva.
   - 4,25–5,5 s: a medida da borda conta de 15,58 até 300,00 m.
4. **Luz.** Borda branca com brilho leve. O interior do polígono fica levemente esbranquiçado e o solo continua legível.
5. **Transição.**
   - 6,5 s: corte seco para o trevo rodoviário.
   - 7,0–7,75 s: uma linha tracejada branca percorre a via, desenhando o acesso.
6. **Interação.** Não há.
7. **TERRENOS (industrial).**
   - O perímetro cresce do centro.
   - A legenda é projetada no terreno.
   - As medidas contam ao lado das bordas, mas só com os números do estudo, marcados como ilustrativos.
   - A rota de acesso se desenha pela via.
   - Nenhuma distância real a cidade ou rodovia é afirmada.

### V03: sobrevoo baixo, rua e portaria [quadro a quadro 4 qps, 0–14 s]

1. **Composição.** Aérea baixa e oblíqua sobre lotes gramados divididos por linhas brancas finas. Capões de árvore e uma rua com postes à esquerda.
2. **Câmera.** Deriva para frente muito devagar (2,5–9,5 s). Depois, cortes secos: 9,75 s rotatória ao nível da rua, 11,0 s calçada, 12,5 s portaria de frente.
3. **Escala.** A arquitetura chega pela escala humana: carro, pedestres e o painel verde da portaria.
4. **Luz.** Sol alto, sombras curtas, vegetação variada (copas amarelas e verdes).
5. **Transição.** Cortes, mas todos olham para o mesmo lado, o que preserva a orientação.
6. **Interação.** Um círculo de toque aparece em 6,25 s, sinal de que a aérea é manipulável.
7. **TERRENOS.** Território → chegada → portaria numa descida contínua de câmera ligada à rolagem, sem cortes, mantendo a direção do eixo de acesso. A variação de copas e de tons é o que tira o aspecto de maquete.

### V06: relevo real, mergulho até a casa e escala humana [quadro a quadro 3 qps, 13–25 s]

1. **Composição.** Começa perto, com uma casa num lote cujo código (H-18/H-19) está pintado no chão.
2. **Câmera.**
   - 13,7–17,7 s: sobe até a aérea do empreendimento inteiro, sobre morros com lagos e mata. A legenda diz “o relevo real”.
   - 18–21,7 s: mergulha pela rua até a casa, girando.
   - 22–23,3 s: passa rente com borrão de movimento.
   - 23,7 s em diante: altura dos olhos, casa com piscina e ipês/jacarandás roxos.
3. **Texto.** Legendas de fala embaixo, palavra a palavra.
4. **Luz.** Saturada demais para a direção do TERRENOS. O relevo e a mata densa dão profundidade.
5. **Transição.** Movimentos amplos e contínuos (subir, mergulhar), com borrão.
6. **Interação.** Não há.
7. **TERRENOS.**
   - O código do lote no chão é um rótulo legível e honesto.
   - Uma árvore de floração como acento de cor local ajuda.
   - O mergulho ao longo da rua leva o olhar até o lote.
   - Não copiar a saturação nem o borrão: o TERRENOS amortece a câmera.

### V05: aérea → interior [quadro a quadro 6 qps, 4–9 s]

1. **Aérea.** Rasante sobre vilas com piscinas e palmeiras, primeiro com borrão (4,0–4,3 s), depois estável.
2. **Corte.** 5,667 s: corte seco para a sala de estar. O primeiro quadro ainda tem borrão, o que mantém a sensação de avanço.
3. **Interior.** Paredes claras, mobília em madeira, luz natural pelas janelas grandes.
4. **Segundo corte.** 7,667 s: corte para a sala de jantar.
5. **TERRENOS.** O interior precisa de luz entrando pelas esquadrias e de mobília em escala. O TERRENOS chega lá sem corte, pelo corte da cobertura e pelo tour de ambientes da mesma casa.

### V10: varanda, vista e anéis de distância [quadro a quadro 3 qps, 22–30 s]

1. **Varanda.** Vista da varanda para a paisagem. O arrasto de dedo gira a vista até a mobília (23–26,6 s).
2. **Passagem para o mapa.** 27,3 s: um painel branco vertical varre a tela e entra o mapa com anéis concêntricos verdes que se expandem.
3. **TERRENOS.**
   - Na natureza, a varanda é o fecho: a câmera para na varanda olhando o horizonte.
   - Os anéis de distância não entram: não há distâncias verificadas.

### V16: a cena vira cartão [quadro a quadro 8 qps, 2–7 s]

1. **Abertura.** Voo para frente sobre a água do fiorde.
2. **Encolhimento.**
   - 2,4–3,4 s: a imagem encolhe até virar um cartão central sobre fundo escuro.
   - O título grande entra no canto superior esquerdo e o corpo de texto à esquerda.
   - As três linhas curtas entram uma a uma, com desfoque.
3. **Pausa.** 4,0–5,5 s: o vídeo segue rodando dentro do cartão.
4. **Volta.** 5,5–6,9 s: as linhas saem na ordem inversa e o cartão volta a ocupar a tela.
5. **TERRENOS.** Um momento de pausa editorial que não interrompe a cena: o canvas recorta para um cartão (`clip-path` no contêiner, sem custo de GPU), entram duas ou três linhas, e a cena reabre. Uso pontual, no máximo uma vez por jornada (o “horizonte” da natureza).

### Demais vídeos [amostrado 1 qps]

| Vídeo | O que se vê | O que vale para o TERRENOS |
|---|---|---|
| **V01** | Satélite de serra com glebas coloridas seguindo as curvas de nível. Título serifado editorial sobre a imagem (“Every plot, mapped online.”). Ficha com polígono e medidas de borda. | **Natureza e grandes áreas:** parcelas irregulares que acompanham o relevo; ficha com polígono e medidas do estudo. |
| **V04** | Masterplan 3D estilizado (lotes amarelos), painel de estoque e ficha em PDF com QR. | **Funcional:** estoque, PDF. Visualmente é o padrão de maquete a superar. |
| **V07** | Personagem em terceira pessoa e escolha de carro. Fecha com afastamento até o satélite atravessando nuvens. | Só o recuo até a escala do território. O jogo e a escolha de carro não entram. |
| **V08** | Lotes em encosta com marcadores numerados. Relógio e clima. Linha-guia do acesso ao lote. | **Natureza:** número do terreno flutuando sobre a encosta; linha de percurso do acesso ao ponto de implantação. Não afirmar orientação solar. |
| **V09** | Satélite → glebas 3D coloridas por situação sobre lavoura, mergulho até a casa. | **Grandes áreas:** a leitura de gleba. A cor de situação fica só onde há estoque. |
| **V11** | Masterplan 2D, ficha com WhatsApp, 360° por lote, situação gerida por planilha, formulário → planilha/e-mail. | **Operação:** fonte única e formulário. Sem canal configurado, nada é enviado. |
| **V12** | Títulos itálicos grandes com sobretítulo em caixa-alta (“Tap any block / Live layout”). | Confirma a hierarquia editorial que o TERRENOS já usa. |
| **V14** | Página editorial branca com títulos enormes (“THE GROUNDS”, “INSIDE THE TERRACE HOUSE”). Desenho em linha virando imagem. Planta explodida. | Hierarquia tipográfica forte e planta explodida como etapa. |

## Zephyr [imagem]

- Um único objeto arquitetônico como protagonista, sobre fundo sálvia acinzentado quase monocromático.
- O ponto focal é a luz âmbar interna vista pelas esquadrias.
- Título serifado com trecho em itálico, corpo em DM Sans e navegação mínima.
- Quatro etapas pequenas no rodapé e um reflexo suave no piso.

**Aplicação:** nos planos próximos, a casa se destaca do entorno, que perde saturação, e as janelas acendem em âmbar (interior visível). O texto fica limpo, com no máximo um título, uma linha de apoio e uma ação.

## Projetos SET77: estado em 03/12/2026 [testado + DOM]

| Projeto | HTTP | Leitura (desktop / celular) | Princípio para o TERRENOS |
|---|---|---|---|
| **Imobiliário** | 200 | Altura 38.367 / 23.989 px. Canvas WebGL do tamanho da tela. Fundo rosado, títulos serifados com itálico (“Espaço, com sentido.”), colagem de cartões. Seção “Vista completa” com a casa fotorrealista e, depois, as etapas “Piso” (casa em raio-X translúcida) e “Esquadrias” (desenho técnico das janelas), numeradas 03 e 07. Console: 5 avisos (ReadPixels no SwiftShader, iframe). | Decompor a mesma casa por camadas construtivas (piso, paredes, esquadrias, cobertura) numa sequência numerada. A casa precisa ter esquadrias reais para isso funcionar. |
| **AURA** | 200 | Torre fotorrealista em céu rosa e azul. Título sobre a torre. Seção “Cobertura” com a torre em 3D e um painel lateral de controles. Nuvens como passagem. Formulário em cartão. Console: 2 avisos (alvo GSAP ausente, extensão WebGL). | O 3D aparece como “vista completa” controlável depois da narrativa fotográfica, com painel lateral discreto. A mesma torre em todas as escalas. |
| **SimFly** | 200 | Aeronave de frente sobre nuvens. Nuvens fazem a ponte entre seções. Globo com rotas. Turbina em 3D. Catálogo em cartões. Console: 4 erros 404 de recurso. | Um objeto condutor que muda de escala; transições motivadas (nuvem = altitude). |
| **Solar** | 200 | Altura 45.829 / 33.330 px. Mundo WebGL próprio: galpão com caminhões ao pôr do sol, cartões de foto sobre a cena, telhado visto de cima (“Precisão, módulo por módulo”), rede elétrica até a cidade, fazenda à noite com marcadores. No celular, a composição é vertical própria e há um configurador. Aviso discreto “Propriedade rural ilustrativa · sem dimensionamento”. Console: 1 aviso. | É o mais próximo da vertente industrial: galpão com doca e caminhões, luz que muda ao longo do filme, texto editorial à esquerda sobre a cena, marcadores rotulados e aviso ilustrativo curto junto ao conteúdo. |
| **Araras** | 200 | Paleta creme e azul, colagem de polaroides. Passagem globo → mapa regional (“Todo caminho leva a um bom encontro”). Console: 0. | Abertura em escala de território que desce até o lugar. Sem copiar polaroides nem azul. |
| **NutriStock** | **404** | “Not Found” (10 bytes) no endereço histórico, em desktop e celular. | Só documentação e código lidos antes (ver `PROJETOS_SET77.md`). A limitação se mantém. |

Sobre esses números:
- As alturas e o console valem para a renderização por software, sem GPU.
- Os efeitos dependentes de GPU podem divergir em aparelho real.
- A rolagem por posições fixas não reproduz a inércia de um usuário.

## O que muda na v0.2 por causa desta leitura

1. **Revelação de implantação em quatro tempos** (V15, Imobiliário): contorno do terreno → arame → volume com materiais → corte com planta. É sempre o mesmo objeto, e o retorno é simétrico.
2. **Isolar o terreno escolhido** (V13): o entorno recua (névoa e dessaturação) antes do corte.
3. **Perímetro que cresce e medida que conta** (V02): na vertente industrial e nas grandes áreas, sempre com números do estudo e o rótulo “estudo ilustrativo”.
4. **Rota de acesso desenhada** (V02, V08) da via ao ponto de implantação, na natureza e na indústria.
5. **Rótulo do terreno no chão ou flutuando** (V06, V08) em vez de painel cobrindo a cena.
6. **Câmera contínua ligada à rolagem e amortecida**, sem os cortes secos e o borrão de V03, V05 e V06. A direção do eixo de chegada se preserva.
7. **Janelas acesas e entorno dessaturado nos planos próximos** (Zephyr).
8. **Pausa editorial em cartão** (V16) uma única vez na jornada da natureza (horizonte).
9. **Composição de celular própria** (Solar): texto embaixo, cena em cima, controles ao alcance do polegar.
10. **Aviso conceitual curto junto ao conteúdo** (Solar), sem bloco de bastidores.
