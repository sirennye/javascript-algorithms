import {
  WALKS, avlInsert, factor, find, pathTo,
} from '../engine/tree';
import { draw, randomKeys, treeStage } from './treeStage';

const CODE = `
def rebalance(n, key):
    f = height(n.left) - height(n.right)
    if f > 1 and key < n.left.key:
        return rotate_right(n)  # LL
    if f < -1 and key > n.right.key:
        return rotate_left(n)  # RR
    if f > 1:  # LR
        n.left = rotate_left(n.left)
        return rotate_right(n)
    if f < -1:  # RL
        n.right = rotate_right(n.right)
        return rotate_left(n)
    return n
`;
const LINES = {
  LL: [3, 4], RR: [5, 6], LR: [7, 8, 9], RL: [10, 11, 12],
};
const KINDS = Object.keys(LINES);
const SIDE = { L: 'esquerda', R: 'direita' };
const CHILD = { L: 'esquerdo', R: 'direito' };
const OTHER = { L: 'R', R: 'L' };
const signed = (value) => (value > 0 ? `+${value}` : String(value).replace('-', '−'));

const steps = (keys) => {
  let root = null;
  return keys.map((key) => {
    const step = avlInsert(root, key);
    root = step.root;
    return { key, ...step };
  });
};
/** Sete chaves com pelo menos três rotações, uma delas dupla. */
const exercise = (size, turns) => draw(() => randomKeys(size), (keys) => {
  const kinds = steps(keys).map(({ kind }) => kind).filter(Boolean);
  return kinds.length >= turns && new Set(kinds).size > 1 && kinds.some((kind) => kind[0] !== kind[1]);
});
const setup = (ctx, keys) => treeStage(ctx, { size: keys.length, levels: keys.length > 3 ? 4 : 3 });

function factors(ctx, root, on = true) {
  WALKS.in(root).forEach((key) => {
    const value = factor(find(root, key));
    ctx.board.note(key, on ? signed(value) : '', Math.abs(value) > 1 ? '#ffb497' : '#ffffff');
  });
}

/** Faz a rotação, em duas partes quando é dupla. */
async function rotate(ctx, stage, {
  stages, kind, at, child, root,
}, pause) {
  const [outer, inner] = kind;
  ctx.lines(...LINES[kind]);
  for (let index = 0; index < stages.length; index += 1) {
    const first = stages.length === 2 && !index;
    if (stages.length === 2) {
      ctx.say(first
        ? `${kind} são duas rotações. Primeiro, o ${child} roda para a ${SIDE[outer]}.`
        : `Agora o ${at} roda para a ${SIDE[inner]}.`, 'hit');
    } else {
      ctx.say(`${kind}: o ${at} roda para a ${SIDE[OTHER[outer]]} e o ${child} sobe.`, 'hit');
    }
    await pause(700);
    await stage.show(stages[index], { ms: 950 });
    await pause(450);
  }
  stage.tintAll(WALKS.in(root), 'base');
}

async function demo(ctx, keys) {
  const { board } = ctx;
  const stage = setup(ctx, keys);
  const list = steps(keys);
  let before = null;
  for (let index = 0; index < list.length; index += 1) {
    const step = list[index];
    const { key, placed } = step;
    ctx.lines(2);
    if (before) {
      ctx.say(`Entra o ${key}, como numa BST.`);
      await stage.bring(key);
      await stage.descend(key, pathTo(before, key), 300);
    } else {
      ctx.say(`Uma AVL é uma BST em que cada nó tem fator −1, 0 ou +1. O ${key} é a raiz.`);
    }
    await stage.show(placed, { ms: 420 });
    board.tint(key, 'base');
    factors(ctx, placed);
    await ctx.beat(index ? 700 : 2000);
    if (step.kind) {
      const [outer, inner] = step.kind;
      board.tint(step.at, 'bad');
      ctx.say(`O ${step.at} ficou com ${signed(factor(find(placed, step.at)))}. O ${key} entrou à ${SIDE[inner]} do filho ${CHILD[outer]}: caso ${step.kind}.`);
      await ctx.beat(2200);
      factors(ctx, placed, false);
      await rotate(ctx, stage, step, ctx.beat);
      factors(ctx, step.root);
      ctx.say('Equilibrada outra vez. A ordem da esquerda para a direita não mudou.');
      await ctx.beat(1300);
    }
    before = step.root;
  }
  ctx.say('Com fatores entre −1 e +1, a altura nunca passa de O(log n).');
}

async function findUnbalanced(ctx, { placed, key, at }, help) {
  const { board } = ctx;
  for (;;) {
    ctx.ask(`O ${key} entrou. Que nó é preciso rodar?`, help > 1 ? 'O fator é a altura à esquerda menos a altura à direita. Só −1, 0 e +1 servem.' : 'Toca no nó desequilibrado, ou diz que está tudo bem.');
    const picked = await Promise.race([board.pick(WALKS.in(placed)), ctx.options('Nenhum, está equilibrada').then(() => undefined)]);
    board.stopPicking();
    ctx.controls.replaceChildren();
    if (picked === at) return;
    if (picked === undefined) {
      ctx.miss('Há um nó com fator +2 ou −2. Sobe a partir da chave nova e conta as alturas dos dois lados.', 'fator');
    } else {
      const value = factor(find(placed, picked));
      board.note(picked, signed(value), '#ffd35c');
      if (Math.abs(value) > 1) ctx.miss(`O ${picked} também está com ${signed(value)}, mas roda-se primeiro o mais baixo.`, 'fator');
      else ctx.miss(`O ${picked} tem fator ${signed(value)}: está equilibrado.`, 'fator');
      await board.shake(picked);
      board.focus(picked);
    }
  }
}

async function chooseKind(ctx, { key, at, kind }, help) {
  const [outer, inner] = kind;
  for (;;) {
    ctx.ask(`Que rotação equilibra o ${at}?`, help > 1 ? `Vê o caminho do ${at} até ao ${key}: dois passos, L para a esquerda e R para a direita.` : 'Escolhe o caso.');
    const picked = await ctx.options(...KINDS);
    if (picked === kind) return;
    ctx.miss(picked[0] === outer
      ? `Do ${at} segue-se para a ${SIDE[outer]}, mas depois o ${key} está à ${SIDE[inner]}, não à ${SIDE[picked[1]]}.`
      : `O lado mais alto do ${at} é o da ${SIDE[outer]}: a primeira letra é ${outer}.`, 'rotacao');
  }
}

async function play(ctx, keys, { help }) {
  const { board } = ctx;
  const stage = setup(ctx, keys);
  const list = steps(keys);
  const start = 2;
  let { root } = list[start - 1];
  let turns = 0;
  ctx.say('');
  ctx.ask('Mantém a árvore equilibrada', 'As chaves entram sozinhas. Tu decides quando e como rodar.');
  await stage.show(root);
  if (help > 1) factors(ctx, root);
  await board.wait(900);
  for (let index = start; index < list.length; index += 1) {
    const step = list[index];
    const { key, placed } = step;
    ctx.lines(2);
    factors(ctx, root, false);
    await stage.bring(key);
    await stage.descend(key, pathTo(root, key), 240);
    await stage.show(placed, { ms: 380 });
    if (help > 1) factors(ctx, placed);
    await findUnbalanced(ctx, step, help);
    if (step.kind) {
      board.tint(step.at, 'bad');
      ctx.hit(`Certo: o ${step.at} tem fator ${signed(factor(find(placed, step.at)))}.`);
      await chooseKind(ctx, step, help);
      factors(ctx, placed, false);
      await rotate(ctx, stage, step, (ms) => board.wait(ms));
      turns += 1;
    } else {
      ctx.hit('Certo: todos os fatores estão entre −1 e +1.');
      factors(ctx, placed);
      await board.wait(900);
      board.tint(key, 'base');
    }
    root = step.root;
  }
  factors(ctx, root);
  stage.tintAll(WALKS.in(root), 'low');
  ctx.ask('A árvore está equilibrada', `${turns} ${turns === 1 ? 'desequilíbrio resolvido' : 'desequilíbrios resolvidos'}. A raiz é o ${root.key}.`);
}

export default {
  id: 'avl',
  title: 'Rodar uma AVL',
  summary: 'Encontra o nó desequilibrado e escolhe a rotação certa: LL, RR, LR ou RL.',
  watch: 'Vê a árvore a equilibrar-se',
  lesson: 'A rotação muda as alturas mas não a ordem. Por isso a altura fica O(log n) e a árvore continua a ser uma BST.',
  code: { title: 'AVL em Python', text: CODE },
  watchInput: () => [10, 20, 30, 40, 50, 25],
  guided: [
    { help: 2, make: () => [50, 30, 40, 20, 10, 35] },
    { help: 1, make: () => exercise(6, 2) },
  ],
  solo: () => exercise(7, 3),
  demo,
  play,
};
