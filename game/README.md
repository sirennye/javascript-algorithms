# AlgoQuest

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
- `src/engine/study.js` é o sistema de estudo: domínio por tema e revisão espaçada. São funções puras, com testes.
- `src/scene/board.js` é a memória em 3D (Three.js): células, blocos, ponteiros, chips e barras. Por cima de cada objeto há um botão HTML verdadeiro, para teclado e leitor de ecrã.
- `src/data/aulas.js` tem a explicação de cada tema e `src/ui/lessonView.js` mostra-a. Reaproveita as animações das perguntas; as perguntas de `check` não podem estar resolvidas na própria explicação (há um teste).
- `src/data/codigo.js` tem o código por montar: `lines`, outras ordens certas em `also` e linhas com erros típicos em `wrong`. Ao mudar, confirma que nenhuma outra ordem dá um programa certo. `src/ui/codeView.js` é o ecrã.
- `src/ui/question.js` pergunta se há certeza. Acertar com dúvida põe a pergunta na revisão; falhar com certeza passa-a à frente (`markCard` em `study.js`).
- O exame confirma cada resposta: certa ou errada, a opção certa marcada, a explicação e a animação. Uma resposta confirmada já não muda, e as que ficam por confirmar não contam.
- `src/data/erros.js` tem os tipos de erro. Cada pergunta pertence a um só (há um teste); nos níveis, `ctx.miss(texto, tipo)` guarda o erro. `src/ui/mistakesView.js` é a página `#erros`, e `#rever-erros` explica os três mais comuns e deixa tentar outra vez. Um erro fica corrigido ao acertar com certeza em dois dias.
- `#treino` é o treino misturado: seis perguntas de temas diferentes e até dois algoritmos já praticados.
- `src/ui/studyView.js` conduz as fases Ver, Prever, Sem pistas, Montar código e Explicar. `src/ui/reviewView.js` é a revisão do dia.
- `src/ui/sound.js` faz os sons com o ZzFX. Um nível com som tem `sound: true` e põe `board.sound = voice`: cada bloco que pousa dá a nota do seu valor. O som só toca depois do primeiro gesto e desliga-se no cabeçalho.
- `.claude/skills/web-game-playtest` é uma skill de terceiros (Apache-2.0, commit 07bce98 de gamedev-skills/awesome-gamedev-agent-skills) para jogar os níveis com um guião. Os guiões estão em `playtests/`: com `game/dist` servido em 127.0.0.1:5199 e o Playwright disponível, `node .claude/skills/web-game-playtest/scripts/playtest.mjs http://127.0.0.1:5199/#nivel-partition --plan game/playtests/partition.json --out PASTA_NOVA`.
- `src/levels/partition.js`, `mergeSort.js` e `race.js` têm `play(ctx, input, { help })` e, se houver fase Ver, `demo(ctx, input)`. Os de Recursão estão em `hanoiPuzzle.js`, `hanoiRecursion.js` e `binarySearch.js`; as hastes, os discos e a pilha de chamadas em 3D vêm de `hanoiStage.js`.
- `src/anim/scenes/` tem uma animação por pergunta, pelo id. Tudo o que vem antes de `film.answer()` aparece com a pergunta, por isso não pode revelar a resposta; o resto é a solução. Quando `draw` devolve um resultado, os testes comparam-no com a resposta do banco. Uma pergunta nova precisa de uma cena nova.
- `src/anim/film.js` descreve os planos e `src/anim/player.js` mostra-os em SVG.
- `src/engine/tree.js` tem as árvores (BST, AVL, percursos) e `src/levels/treeStage.js` põe-nas de pé na cena 3D. São a base de `bst.js`, `walks.js` e `avl.js`.
- `src/data/explicar.js` tem as perguntas da fase Explicar.
- `src/worlds.js` junta os níveis e os temas do exame em mundos. Os níveis em `STUDY_LEVELS` entram na revisão do dia.
- `src/ui/homeView.js` é a página inicial em bento grid, com estilos em `src/hub.css`. `src/ui/field.js` desenha o grafo do fundo, onde corre uma pesquisa em largura. `src/engine/habit.js` tem a sequência de dias, o desafio do dia (`#desafio`) e as conquistas, com testes.
