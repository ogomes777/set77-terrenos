# Storyboard de navegação proposto
Os percentuais são progresso dentro da jornada guiada, não tempo de vídeo nem garantia de implementação. O usuário pode saltar para lotes/contato a qualquer momento.

| Cena | Progresso | Quadro e câmera | Informação/ação | Referência |
|---|---|---|---|---|
| 01 Território | 0–12% | Grande paisagem, aproximação lenta sem texto excessivo | Escolher vertente; “Explorar terrenos” | V16, Zephyr |
| 02 Chegada | 12–25% | Aérea inclina até portaria, mesma geografia | Apresentar entrada e organização | V03 0–14s; V10 12–24s |
| 03 Vida cotidiana | 25–40% | Percurso entre lazer, água, quadras e conveniência | POIs úteis, grupos de amenidades | V08 2–18s; V11 46–64s |
| 04 Compreender | 40–53% | Subir ao masterplan, ruas orientam movimento | Lotes aparecem progressivamente; legenda | V01 10–16s; V09 22–36s |
| 05 Escolher | 53–65% | Câmera estabilizada, lote destacado | Filtros, toque, busca por unidade | V04 2–22s; V12 12–26s |
| 06 Imaginar | 65–80% | Mesmo lote, terreno vazio → implantação de casa | Ver possibilidades de construção | V15 2–6s; V06 18–28s |
| 07 Entrar | 80–90% | Aproximar fachada e percorrer interiores | Tour opcional e planta, retorno claro | V05 4–18s; V13 8–12s |
| 08 Conversar | 90–100% | Abrir horizonte e devolver espaço à interface | Resumo do lote/projeto e próximo passo | AURA; Solar configurador |

## Continuidade espacial
A coordenada do lote não muda entre masterplan, maquete e residência. Três casas do briefing já aparecem no cenário conceitual; lotes restantes mantêm contorno vazio até seleção. Portaria, ruas e equipamentos precisam se manter alinhados entre todas as cenas. Sem reset arbitrário de mundo no meio da rolagem.

## Relógios separados
Scroll controla trajetória, revelação de texto e transição de escala. Tempo controla água/folhas/ambiente muito sutis enquanto a cena está visível; não avança câmera sem intenção. Pointer apenas inclina elementos leves ou controla exploração após entrada explícita. Seleção comercial não depende de continuar scrollando.

## Entrar em exploração
Capturar pose e progresso atuais; animar até pose estável do masterplan; entregar câmera ao orbit com limites. Mostrar “Voltar à jornada”. Ao sair, restaurar pose e progresso salvos. Não capturar wheel do documento no canvas fora da exploração. Em touch, toque seleciona; arrasto significativo não seleciona acidentalmente.

## Cinemática
Spline de posição + alvo, com tangente e velocidade amortecidas; quaternion para orientação. Sem roll acrobático. Evitar easings que parem em toda seção. Ritmo: abertura lenta, deslocamento breve, pausa longa na escolha. Continuar/reverter não duplica animação nem perde seleção. Scroll rápido não atravessa geometria nem salta elementos essenciais.

## Outras vertentes
Tabelas de cena próprias de natureza, industrial e grandes áreas: `DIRECAO_V0.2.md` (substitui o resumo abaixo).
Natureza: revelar relevo, horizonte, acesso e implantação discreta. Industrial: leitura aérea, frente de acesso, conexão logística, cenário de ocupação demonstrativo. Grandes áreas: limites e escala territorial; mostrar unidade original e conversão apenas quando definida. Reutilizar controles; não fingir que todo terreno possui infraestrutura do condomínio.
