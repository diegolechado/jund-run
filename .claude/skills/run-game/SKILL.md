---
name: run-game
description: Inicia o jogo Corrida em Jundiaí em um servidor local e abre no navegador. Use quando pedirem para rodar, executar, abrir ou jogar o jogo.
---

Inicie o jogo e responda em português, em poucas linhas.

1. Veja se ele já está no ar: procure nas portas 8000 a 8010 de `127.0.0.1` uma página que contenha `<title>Corrida em Jundiaí</title>`.
   - Se achar, não inicie outro servidor: abra esse endereço no navegador padrão e pule para o passo 4.
2. Na raiz do projeto, rode `npm start` em segundo plano. Ele usa a primeira porta livre a partir da 8000 e abre o navegador sozinho. Não precisa de `npm install`.
3. Leia na saída o endereço (`Corrida em Jundiaí: http://127.0.0.1:PORTA/`) e confirme que `/` e `/jogo.js` respondem 200. Se falhar, mostre o erro.
4. Informe o endereço e os controles: setas ou WASD para dirigir, Espaço para o freio de mão, R para voltar à pista.

Encerre o servidor só se pedirem, e apenas o que foi iniciado nesta sessão.
