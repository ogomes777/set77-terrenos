# Benchmarks SET77 — inspeção em 03/12/2026
## Matriz de alcance
| Projeto | Endereço recuperado | Inspeção nesta rodada | Limite |
|---|---|---|---|
| Imobiliário de casas | https://777-labs-imobiliario.vercel.app/#perspectiva | Navegador, DOM, imagem e HTML `dist/index.html`; controller `dist/structure-reveal.js` | Modo 3D apresentou fallback no navegador; não auditar como funcionando |
| AURA Residence | https://set77-aura-residence.vercel.app/ | Navegador/DOM, abertura, seletor descrito na UI; README da branch e QA de câmeras | Parte da navegação por hash não levou ao estado esperado no instante observado; seletor não foi testado integralmente |
| Solar | https://set77-solar-engine.vercel.app/ | Navegador/DOM, cena inicial e configurador; repo público e diretor/shot table | Algumas imagens/3D do configurador não apareceram; não atestar todo o percurso |
| SimFly | https://777-labs-aviation.vercel.app/ | Navegador/DOM e screenshots da abertura e anatomia; código da main e release V28 | Deploy SimFly e main conceitual têm diferenças visíveis; não assumir mesmo commit |
| Araras | https://araras-bar-set77.onrender.com/ | Navegador/DOM, abertura e HTML atual disponível no repo | Não executar reserva/evento nem atestar fluxo comercial não testado |
| NutriStock | https://nutristock-set77-github-preview.onrender.com/#creatina | Navegador retornou Not Found; README, `cinema/system.js` e prompt V3 lidos | Sem inspeção visual da landing atual; recuperar serviço atual antes de dizer visto |

URLs servem para revisão, não são destinos de edição deste projeto. Não usar site SimFly homônimo recuperado em email como se fosse esta landing.

## Imobiliário de casas — o que existe e o que transferir
HTML `dist/index.html` organiza abertura, coleções, galeria viva, perspectiva estrutural, portal, ambientes, atendimento e contato. Scripts e CSS separados mantêm responsabilidades por cena. O controller de structure-reveal documenta timeline GSAP como dono de largura/altura/handoff e controla apenas grupos de fragmentos e imagem; pausa fora da viewport e em aba oculta; reduz frequência em pointer coarse e respeita reduced-motion.
Transferir: camadas de arquitetura e entrada no espaço com seleção preservada; otimizar efeitos por grupos; retornar ao conteúdo sem depender do canvas. Não transferir a pilha de dezenas de patches/CSS como arquitetura inicial do Terrenos.
Arquivos lidos via GitHub: `dist/index.html` blob SHA 1599fa87fecaeca0623a8c6508d025df9bb458bc; `dist/structure-reveal.js` blob SHA 825bf99659764d01e551d1889201d9c33e109e7c. SHA de blob não é commit de deploy.

## AURA — unidade dentro do mesmo edifício
README da branch `empreendimento-aura-residence` registra derivação da matriz V70 e cinco perspectivas do mesmo empreendimento; reuso da mesma torre no hero e marca vazada; camadas e portal ligados a edifício. A UI atual apresenta torre → pavimento → unidade → planta → 3D, quatro tipologias e horário do sol; são dados do estudo AURA, não do Terrenos.
QA de 23/11/2026 exige as mesmas câmeras, orientação, portas/vãos, ilha, varanda e paisagem coerente; sobreposição 50% para conferir resultados. Renders bonitos não provam geometria correta.
Transferir: masterplan → quadra → lote → implantação → interior com o MESMO cadastro/asset mestre. Não inventar uma casa diferente a cada câmera.

## SimFly — fonte contínua de direção
Repo `ogomes777/777-labs-aviation`, main clonada apenas para consulta; HEAD e1dad563fc8e5f3ba5eeaf86eeb1b5f0aab87e5a. Arquivos lidos: `README.md`, `CLAUDE.md`, `src/app/page.tsx`, `src/experience/director.ts`, `src/experience/cameraPath.ts`. Release SIMFLY V28 recuperada é pacote histórico de patches, não cópia completa da versão em produção.
No código: frame contínuo fora do render de React; store de estados discretos; tempo amortecido, quality/motion tiers, perf e ponte para formulário; trilhas eye/target/fov com CatmullRom centripetal e enquadramento portrait; passagem exterior → janela/cabine → anatomia → interior. README descreve nove capítulos e modos de qualidade/fallback.
No deploy atual observado: identidade SimFly, aeronave de frente sobre nuvens, interface de temas/idiomas, anatomia com hotspots, interior, galeria, catálogo e CTAs contextuais. Não copiar contatos nem especificações de aeronaves. A página pública tem conteúdo diferente da main lida: considerar divergência de versão.
Transferir: escala e transformação do MESMO objeto; pontos técnicos úteis; câmera ligada à geometria; seleção que contextualiza atendimento.

## Solar — uma infraestrutura que vira narrativa
Repo `ogomes777/set77-solar-engine`, branch default `claude/gracious-brahmagupta-lylah0`, HEAD bb634de8d40bfa8c6f7a4b0f6ca661913d02a87f. Lidos `AGENTS.md`, documentação de direção/contexto e `app/src/experience/film-director.ts`, `shots.ts`. Código pode divergir do deploy; não foi identificado SHA público do deploy nesta rodada.
Diretor: scroll nativo → T contínuo → ts amortecido → assinantes; film/inspect; pause/resume; measurement do layout fora de todos os frames. Shot table contém eye/target/lens e overrides portrait, holds para reduced-motion e light cues separados de estimativa energética. Atos: lugar, superfície, célula, caminho, rede, cidade, campo, decidir.
Briefing recuperado do usuário pede placa que desmonta/remonta, câmera seguindo fios, cidade acendendo e continuidade para fazenda. Isso esclarece “filme”: transição por causa espacial, não animação decorativa genérica. Há histórico de travamento no globo e bug de fluxo: metas para evitar, não padrões a reproduzir.
Transferir: mesma geografia atravessada pelo filme, iluminação que explica o sistema e pausa de exploração sem perder narrativa. Para terrenos: paisagem → portaria → lazer → masterplan → lote → casa → atendimento.

## NutriStock — propriedade de motion e precisão estética
README e `cinema/system.js` lidos na main: camada global sobre DX20/DX21/DX22, capítulos com gramáticas rise/depth/plot/neon/focus/climb; produto revelado por luz; variante muda na mesma âncora; intro curta/pulável, fallback e reduced-motion. O build remonta `dist` de binários: editar dist isoladamente não é necessariamente persistente.
Prompt V3 da creatina documenta uma seção: início escuro e luz vermelha orgânica revelada por scroll; pote/copy parados; rejeição de ribbons com aparência de adesivo, pedras repetitivas, microtextos e cenários azuis não aprovados. A implementação V2 não era aprovação estética.
Transferir: cada capítulo tem comportamento próprio, mas uma direção comum; luz com materialidade e topologia precisas; comparar resultado real com referência. A cor vermelha esportiva não é identidade do Terrenos.

## Araras — identidade vivida e escala de lugar
HTML consultado no repo `ogomes777/leading-ARARAS-PRO-MUNDO`, `index.html`, blob SHA 8db870c2174daac5b45edb7cefeaf0b3bcf91af1. Abertura com polaroids e vegetação, portal com vídeo/poster, cardápio e galerias, história com comparação, território e marca, percurso globo/mapa/fachada. Navegador mostrou identidade azul, fotografia da casa e culinária, controles de idioma/tema e a mesma estrutura editorial.
Transferir: especificidade do lugar, transição com objeto condutor e conteúdo real; a arquitetura nasce da história do produto. Não colar polaroids, uvas, bar, avatar ou azul só porque funcionaram em outro contexto.

## Convergência
O nível SET77 está em continuidade espacial, direção de luz, tipografia com hierarquia, interação que revela informação, preservação de contexto e QA visual real. Nenhuma biblioteca ou número de agentes garante esse resultado. Pacote de execução define responsabilidades e provas, sem importar marcas, código ou mídias desses projetos.
