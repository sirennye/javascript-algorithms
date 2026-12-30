import {
  WALKS, avlInsert, build, factor, find, height,
} from '../../engine/tree';

const KEYS = [50, 30, 70, 20, 40, 60, 80];
const VIEW = { y: 40, dy: 56 };
const signed = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));
const nodes = (keys) => keys.map((key) => `n${key}`);

/** Visita os nós pela ordem dada, com as chaves a saírem em baixo. */
function visitAll(film, order, y, ms = 750) {
  const half = (order.length - 1) / 2;
  order.forEach((key, index) => {
    film.tone('low', `n${key}`);
    film.box(`o${index}`, 240 + (index - half) * 54, y, key, { w: 48, tone: 'low' });
    film.shot(`${order.slice(0, index + 1).join(', ')}`, ms);
  });
}

export default {
  'exp-bst-1': {
    height: 290,
    draw(film) {
      const keys = [10, 20, 30, 40, 50];
      const ids = film.row('k', keys, { y: 30, w: 46 });
      film.shot('As chaves já vêm por ordem.');
      film.tone('pivot', ids[0]);
      film.shot('Que forma vai ter a árvore?');
      film.answer();
      keys.forEach((key, index) => {
        film.drop(ids[index]);
        film.tree(build(keys.slice(0, index + 1)), { y: 75, dy: 46 });
        film.tone('low', `n${key}`);
        film.shot(index ? `O ${key} é maior que todas: vai para a direita.` : 'O 10 é a raiz.', 1100);
      });
      film.shot(`${keys.length} chaves, altura ${height(build(keys)) - 1}: n − 1. É uma lista ligada.`, 2400);
    },
  },
  'exp-bst-2': {
    height: 240,
    draw(film) {
      const root = build([50, 30, 70, 20, 40, 60, 80, 35]);
      film.tree(root, VIEW);
      film.shot('Uma BST com oito chaves.');
      film.tone('high', 'n30');
      film.shot('Apagas o 30, que tem dois filhos.');
      film.answer();
      film.tone('pivot', 'n35');
      film.shot('O sucessor é o 35, a menor chave à direita do 30.', 1800);
      const { x, y } = film.items.get('n30');
      film.drop('n30', 'n30^', 'n20^', 'n40^', 'n35^');
      film.put('n35', { x, y });
      film.link('a', 'n50', 'n35', { arrow: false });
      film.link('b', 'n35', 'n20', { arrow: false });
      film.link('c', 'n35', 'n40', { arrow: false });
      film.shot('Sobe para o lugar vazio.', 1500);
      film.tone('low', 'n20', 'n40');
      film.shot('20 < 35 < 40: tudo continua do lado certo.', 2400);
    },
  },
  'exp-bst-3': {
    height: 240,
    draw(film) {
      film.tree(build([50, 30, 70, 20, 40, 60, 80, 35]), VIEW);
      film.shot('Uma BST de altura h = 3.');
      film.text('q', 20, 20, 'Procura 35', { anchor: 'start', tone: 'pivot' });
      film.shot('Quantas chaves tens de comparar?');
      film.answer();
      [50, 30, 40, 35].forEach((key, index, path) => {
        if (index) film.tone('pivot', `n${key}^`);
        film.tone(key === 35 ? 'low' : 'pivot', `n${key}`);
        film.shot(key === 35 ? 'Encontrado, no último nível.' : `35 ${path.at(-1) < key ? '<' : '>'} ${key}: desce um nível.`, 1200);
      });
      film.shot('Uma comparação por nível: O(h). Os outros ramos nem se veem.', 2400);
    },
  },
  'exp-perc-1': {
    height: 245,
    draw(film) {
      const root = build(KEYS);
      film.tree(root, { y: 40, dy: 58 });
      film.shot('As menores estão à esquerda, as maiores à direita.', 1700);
      film.shot('Por que ordem visitas os nós?');
      film.answer();
      visitAll(film, WALKS.in(root), 220);
      film.shot('Em ordem: esquerda, raiz, direita. Sai tudo ordenado.', 2400);
    },
  },
  'exp-perc-2': {
    height: 245,
    draw(film) {
      const root = build(KEYS);
      film.tree(root, { y: 40, dy: 58 });
      film.shot('Sete nós para visitar.');
      film.tone('pivot', 'n50');
      film.shot('O 50 é a raiz. Quando chega a vez dele?');
      film.answer();
      visitAll(film, WALKS.post(root), 220);
      film.shot('Esquerda, direita, raiz: o 50 é o último.', 2400);
    },
  },
  'exp-perc-3': {
    height: 245,
    draw(film) {
      const root = build(KEYS);
      film.tree(root, { y: 40, dy: 58 });
      film.shot('n = 7 nós.');
      film.shot('Quanto trabalho dá visitar todos?');
      film.answer();
      WALKS.pre(root).forEach((key, index) => {
        if (index) film.tone('low', `n${key}^`);
        film.tone('low', `n${key}`);
        film.text('n', 240, 222, `${index + 1} de 7`, { tone: 'pivot' });
        film.shot(`Visita o ${key} uma vez.`, 650);
      });
      film.shot('Cada nó conta uma vez e cada ramo é descido e subido: O(n).', 2400);
    },
  },
  'exp-avl-1': {
    height: 300,
    draw(film) {
      const keys = [10, 20, 30, 40, 50, 60];
      film.row('k', keys, { y: 30, w: 46 });
      film.shot('Chaves por ordem, o pior caso de uma BST.');
      film.shot('E se for uma AVL?');
      film.answer();
      film.drop(keys.map((_, index) => `k${index}`));
      film.text('t', 240, 20, 'BST', { tone: 'high' });
      film.tree(build(keys), { y: 52, dy: 45 });
      film.tone('high', nodes(keys));
      film.shot('Sem rotações: 6 níveis.', 1900);
      film.put('t', { text: 'AVL', tone: 'low' });
      const root = keys.reduce((tree, key) => avlInsert(tree, key).root, null);
      film.tree(root, { y: 52, dy: 45 });
      film.tone('low', nodes(keys));
      film.shot(`Com rotações: ${height(root)} níveis.`, 1900);
      film.shot('Os fatores ficam entre −1 e +1, por isso a altura é O(log n).', 2400);
    },
  },
  'exp-avl-2': {
    height: 245,
    draw(film) {
      const before = build([50, 30, 70, 20, 40, 10]);
      film.tree(before, { y: 36, dy: 44 });
      film.shot('Uma árvore por equilibrar.');
      film.tone('high', 'n50');
      film.shot(`O 50 tem fator ${signed(factor(find(before, 50)))}. Vai rodar.`, 1700);
      film.answer();
      const after = avlInsert(build([50, 30, 70, 20, 40]), 10).root;
      film.tree(after, { y: 36, dy: 44 });
      film.shot('O 30 sobe e o 50 desce. O 40 muda de pai.', 2000);
      const keys = WALKS.in(after);
      keys.forEach((key) => film.box(`o${key}`, film.items.get(`n${key}`).x, 220, key, { w: 46, tone: 'low' }));
      film.tone('low', nodes(keys));
      film.shot('Da esquerda para a direita: a ordem é a mesma de antes.', 1900);
      film.tree(before, { y: 36, dy: 44 });
      film.shot('Antes…', 1300);
      film.tree(after, { y: 36, dy: 44 });
      film.shot('…e depois. Só mudaram as alturas.', 2200);
    },
  },
  'exp-avl-3': {
    height: 215,
    draw(film) {
      const step = avlInsert(build([30, 10]), 20);
      film.tree(build([30, 10]), VIEW);
      film.shot('Uma AVL equilibrada.');
      film.tree(step.placed, VIEW);
      film.tone('pivot', 'n20');
      film.shot('Entra o 20 e o 30 fica com fator +2.', 1700);
      film.answer();
      film.tree(step.stages[0], VIEW);
      film.shot('Primeira rotação: o 10 roda para a esquerda.', 1900);
      film.tree(step.stages[1], VIEW);
      film.shot('Segunda rotação: o 30 roda para a direita.', 1900);
      film.tone('low', 'n10', 'n20', 'n30');
      film.shot('É o pior caso. A altura voltou à de antes, por isso para aqui.', 2400);
    },
  },
};
