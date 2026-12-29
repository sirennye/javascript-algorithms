# Próximo passo

Jogo para treinar o teste de Algoritmos e Estruturas de Dados: o jogador prevê o passo seguinte de cada algoritmo.

```
npm install
npm run game:dev     # abre o jogo em modo de desenvolvimento
npm run game:build   # cria game/dist/index.html, um único ficheiro
npx jest game        # testes do motor e do modo exame
npm run game:lint
```

- `src/engine/steps.js` corre os algoritmos de `../src` e grava os passos. As respostas certas vêm daí.
- `src/engine/exam.js` sorteia e corrige as perguntas de `src/data/perguntas-aed.json`.
- `src/levels/` tem um ficheiro por nível, com um método `start(api)`. A moldura comum está em `src/ui/levelView.js`.
- `src/worlds.js` junta os níveis e os temas do exame em mundos. Para acrescentar um nível, cria o ficheiro e regista-o aqui.
