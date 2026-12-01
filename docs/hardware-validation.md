# Validação dos sensores

- [x] O navegador encontrou o CYCPLUS S3 32017 e mostrou o serviço CSC `0x1816` e a característica de medição `0x2A5B` com notificações.
- [ ] Confirmar, pedalando, que as notificações trazem rotações da roda (bit 0 e campos de roda) e que a distância cresce corretamente.
- [ ] Confirmar que três CYCPLUS S3 ficam conectados ao mesmo computador e enviam notificações simultaneamente.

Ao tentar o seletor Web Bluetooth a partir da automação do navegador, a seleção nativa do dispositivo não pôde ser concluída por esse controle remoto. A conexão física no jogo permanece pendente de uma seleção manual no Chrome.

Os dois últimos itens dependem dos sensores físicos em uso. Testes automatizados cobrem o processamento dos pacotes e o gerenciamento de conexões simuladas, mas não certificam o adaptador Bluetooth real.

O fluxo com três sensores simulados foi executado no navegador: os três chegaram ao estado **Pronto**, a corrida iniciou e uma notificação de um sensor avançou somente seu ciclista.
