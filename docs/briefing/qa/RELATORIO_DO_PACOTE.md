# Validação do pacote V1 — 03/12/2026

| Verificação | Resultado |
|---|---|
| ZIP de entrada aberto e inventariado | PASS: 16 vídeos |
| Duração total | 693,29s |
| Vídeo avulso duplicado | PASS: SHA idêntico ao V16 |
| Originais preservados e legíveis por ffprobe | PASS: 16/16 |
| Folhas de contato e manifesto | PASS: 16/16, 347 amostras |
| Integridade de referências locais | PASS: arquivos presentes |
| Sintaxe JavaScript do visualizador | PASS: node --check |
| Extração de todos os quadros de teste | PASS: V15, 729 PNG + 729 timestamps |
| Execução visual do visualizador local em browser | PENDING: navegador local ausente; download do runtime recusado por rede |
| Compatibilidade de reprodução em todos os browsers | PENDING: não certificada |
| Áudio integral / cada frame de todos os vídeos | PENDING: não transcritos/auditados exaustivamente |
| Landing final/backend/modelo 3D | Fora desta entrega: pacote de execução |

O teste de extração foi feito em pasta temporária e não incluído para não duplicar 255MB de quadros de um único vídeo. Script permite repetir com ffmpeg/ffprobe. O browser remoto foi usado para inspecionar benchmarks, não para alegar QA visual do visualizador local. O ZIP final tem hashes de cada arquivo e foi verificado com testzip.

Os procedimentos em skills/ são playbooks portáteis lidos por humanos/Claude/Codex; não ferramentas instaladas. Papéis de agents/ são contratos de trabalho, não prova de execução multiagente.
