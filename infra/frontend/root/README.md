# Bike Play

Corrida local para uma a três bicicletas ergométricas, cada uma com um sensor CYCPLUS S3 na roda. A pista é vista de cima; a primeira pessoa a completar a distância configurada ganha.

## Executar

Requer Python 3 para servir os arquivos e Chrome com Bluetooth no computador.

```powershell
python -m http.server 5173 --bind 127.0.0.1
```

Abra `http://127.0.0.1:5173` no Chrome. `localhost` é um contexto permitido pelo Web Bluetooth. Não abra o arquivo HTML diretamente.

1. Informe o nome e a circunferência da roda de cada ciclista. O valor inicial é 2300 mm e pode ser calibrado.
2. Clique em **Conectar sensor** para cada bicicleta e escolha o CYCPLUS S3 correspondente. Pedale até aparecer **Pronto**.
3. Defina a distância de cada volta e a quantidade de voltas; clique em **Iniciar corrida**.

Os nomes, as circunferências e a configuração da corrida ficam no armazenamento local do navegador. Nenhuma conta ou servidor remoto é usado.

## Testes

Requer Node.js. Não há dependências para instalar.

```powershell
npm.cmd test
```

## Limites verificados

O serviço CSC (`0x1816`) e a característica de medição (`0x2A5B`) foram vistos no CYCPLUS S3 32017. A leitura de rotações pedalando e a estabilidade de três conexões simultâneas ainda precisam ser conferidas com os sensores físicos; veja [validação do hardware](docs/hardware-validation.md).
