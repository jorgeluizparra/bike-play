# Bike Play — desenho da primeira versão

## Intenção

Criar uma corrida local para uma a três pessoas em bicicletas ergométricas. Cada bicicleta usa seu próprio sensor CYCPLUS S3 instalado na roda aro 29. Pedalar move um ciclista em um circuito com curvas visto inteiro de cima. A corrida dá um objetivo comum e anuncia o primeiro a completá-lo.

## Objetivos

- Conectar de um a três sensores CYCPLUS S3 ao mesmo computador, pelo Chrome.
- Associar cada sensor a um nome e a um ciclista visualmente distinto.
- Antes da largada, configurar a distância de uma volta e o número de voltas para todos.
- Medir a distância individual a partir das rotações da roda e mostrar posição, volta, distância, velocidade e progresso durante a corrida.
- Encerrar a corrida quando o primeiro ciclista completar a distância total; exibir troféu e nome do vencedor.

## Fora da primeira versão

- Corridas entre computadores, contas, placar online e histórico remoto.
- Controle de resistência da bicicleta.
- Sensores de outros modelos.

## Restrições e dados observados

- O CYCPLUS S3 32017 expôs o serviço Cycling Speed and Cadence (UUID 0x1816). A característica CSC Measurement (0x2A5B) tem notificações. O dispositivo também expôs CSC Feature (0x2A5C), Sensor Location (0x2A5D), SC Control Point (0x2A55), Battery Service (0x180F) e outros serviços de identificação e fabricante.
- O sensor está montado na roda. Aro 29 não fixa a circunferência exata, que varia com o pneu; cada bicicleta terá ajuste da circunferência da roda em milímetros. Valor inicial sugerido: 2300 mm, claramente ajustável antes da corrida.
- Web Bluetooth no Chrome requer contexto seguro (`localhost` ou HTTPS), gesto do usuário para escolher cada dispositivo e autorização separada para cada sensor.
- A capacidade real do adaptador Bluetooth para manter três conexões simultâneas será validada com três sensores físicos.
- O diretório do projeto estava vazio e não era um repositório Git quando este documento foi criado.

## Abordagens

1. **Página local no Chrome — escolhida.** Usa Web Bluetooth, dispensa instalação de aplicativo e permite uma primeira corrida jogável no computador existente. A disponibilidade depende do Chrome e do adaptador Bluetooth.
2. **Aplicativo instalado no computador.** Dá mais controle sobre o Bluetooth, mas acrescenta instalação e trabalho de distribuição antes da primeira corrida.

## Experiência proposta

### Preparação

Uma tela permite adicionar de um a três ciclistas. Para cada um, a pessoa informa um nome, escolhe seu CYCPLUS S3 pelo seletor Bluetooth do Chrome e ajusta a circunferência da roda. O cartão mostra conectado, desconectado ou aguardando dados. Os sensores são conectados um de cada vez. Antes de começar a corrida, a tela também permite configurar a distância de uma volta e o número de voltas; mostra a distância total resultante. A largada fica disponível quando todos os ciclistas adicionados, no mínimo um e no máximo três, estiverem conectados e recebendo dados.

### Corrida

Um único circuito com curvas fica inteiramente visível de cima. Cada ciclista tem cor e nome próprios. Um painel compacto mostra velocidade, volta atual e distância/progresso de cada um, além da meta comum. A posição visual de cada ciclista corresponde à sua distância acumulada módulo a distância da volta. Quando dois ciclistas ocuparem a mesma posição, ambos continuam identificáveis. Uma contagem regressiva de três segundos antecede a largada.

### Chegada e falhas

O primeiro ciclista cuja distância acumulada alcançar `distância da volta × número de voltas` vence. Em uma corrida solo, ele recebe o troféu ao completar a meta. A corrida congela para todos e mostra um troféu e o nome do vencedor, com opção de nova corrida. Se um sensor desconectar, o respectivo ciclista para de avançar e recebe indicação de desconexão; os outros continuam. A reconexão usa um botão explícito. Se a leitura recebida não trouxer dados de rotação da roda, a tela mostra um erro de compatibilidade e não usa cadência como substituto silencioso.

## Medição

O jogo assina notificações de CSC Measurement para cada sensor. Compara o contador cumulativo de rotações da roda entre notificações e multiplica a diferença pela circunferência configurada. Calcula velocidade pelo intervalo dos timestamps de evento da roda, tratando o retorno do contador/timestamp e descartando saltos implausíveis. O valor inicial de cada sensor vira a linha de base na largada; rotações anteriores à largada não contam. Sem novas rotações, a velocidade apresentada retorna a zero após um intervalo curto. A distância permanece acumulada após pausa ou desconexão.

## Decisões do construtor a validar

- Interface em português e uso no computador em tela cheia.
- Dados locais no navegador: nomes e circunferências lembrados; configuração de voltas pode ser lembrada. Nenhum dado sai do computador.
- Circunferência padrão provisória de 2300 mm por roda; usuário pode calibrar.
- Mínimo de um e máximo de três ciclistas para largar.
- Visual do circuito como o esboço B escolhido na conversa; detalhes de arte e cores ficam para implementação.
