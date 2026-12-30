import {
  WALKS, build, find, gapOf, height, insert, pathTo, remove, successor,
} from '../engine/tree';
import {
  draw, randomKeys, slotId, treeStage,
} from './treeStage';

const CODE = `
def insert(n, key):
    if n is None:
        return Node(key)
    if key < n.key:
        n.left = insert(n.left, key)
    else:
        n.right = insert(n.right, key)
    return n

def successor(n):
    n = n.right
    while n.left is not None:
        n = n.left
    return n
`;

const sign = (key, other) => (key < other ? '<' : '>');
const twoChildren = (root) => WALKS.in(root).filter((key) => find(root, key).left && find(root, key).right);

/** Sete ou oito chaves, com quatro níveis no máximo e um nó interior para apagar. */
const exercise = (size, start) => {
  const { keys, choices } = draw(() => {
    const list = randomKeys(size);
    const root = build(list);
    return { keys: list, root, choices: twoChildren(root) };
  }, ({ root, choices: found }) => height(root) === 4 && found.length > 1);
  return { keys, start, gone: choices[Math.floor(Math.random() * choices.length)] };
};

/** `open` deixa espaço para os lugares vazios por baixo das folhas. */
function setup(ctx, { keys }, open) {
  const levels = Math.max(height(build(keys)), open ? height(build(keys.slice(0, -1))) + 1 : 0);
  return treeStage(ctx, { size: keys.length, levels });
}

async function erase(ctx, stage, root, gone, next) {
  const { board } = ctx;
  await board.remove(gone);
  await stage.show(remove(root, gone), { ms: 800 });
  board.tint(next, 'low');
}

async function demo(ctx, input) {
  const { board } = ctx;
  const stage = setup(ctx, input);
  const [first, ...others] = input.keys;
  let root = insert(null, first);
  await stage.show(root);
  ctx.lines(2, 3);
  ctx.say(`A primeira chave, ${first}, é a raiz.`);
  await ctx.beat(1500);
  for (let index = 0; index < others.length; index += 1) {
    const key = others[index];
    const path = pathTo(root, key);
    await stage.bring(key);
    for (let step = 0; step < path.length; step += 1) {
      const other = path[step];
      ctx.lines(...(key < other ? [4, 5] : [6, 7]));
      ctx.say(`${key} ${sign(key, other)} ${other}: segue para a ${key < other ? 'esquerda' : 'direita'}.`);
      await stage.beside(key, other);
      await ctx.beat(index < 2 ? 700 : 350);
    }
    ctx.lines(2, 3);
    ctx.say(`Não há mais ninguém: o ${key} fica aqui.`);
    root = insert(root, key);
    await stage.show(root);
    board.tint(key, 'base');
    await ctx.beat(index < 2 ? 700 : 300);
  }
  const { gone } = input;
  const next = successor(root, gone);
  ctx.lines(11, 12, 13, 14);
  ctx.say(`Agora apaga-se o ${gone}, que tem dois filhos.`);
  board.tint(gone, 'bad');
  await ctx.beat(1500);
  ctx.say(`O lugar fica para o sucessor: uma vez à direita e depois sempre à esquerda. É o ${next}.`);
  board.tint(next, 'pivot');
  await ctx.beat(1900);
  await erase(ctx, stage, root, gone, next);
  ctx.say(`O ${next} é maior que tudo à esquerda e menor que o resto à direita. A ordem mantém-se.`);
}

async function placeKey(ctx, stage, root, key, help) {
  const { board } = ctx;
  await stage.bring(key);
  const free = stage.openSlots(root);
  const right = gapOf(root, key);
  if (help > 1) board.tint(root.key, 'pivot');
  for (let found = false; !found;) {
    ctx.ask(`Onde entra o ${key}?`, help > 1 ? 'Começa na raiz: se for menor vai para a esquerda, se for maior para a direita.' : 'Toca num dos lugares vazios.');
    const id = await board.pick(free.map(({ rank }) => slotId(rank)));
    const chosen = free.find(({ rank }) => slotId(rank) === id);
    board.stopPicking();
    found = chosen.rank === right;
    if (!found) {
      const { key: other, side } = chosen.trail.find((turn) => (key < turn.key) !== (turn.side === 'left'));
      const before = board.blocks.get(other).tint;
      ctx.miss(`Assim, o ${key} ficava à ${side === 'left' ? 'esquerda' : 'direita'} do ${other}, mas ${key} ${sign(key, other)} ${other}.`, 'lado-bst');
      board.tint(other, 'bad');
      const { x, y } = stage.slotAt(chosen.rank);
      await board.move(key, { x, y, z: 0.7 });
      await board.wait(1200);
      await stage.back(key);
      board.tint(other, before);
      board.focus(id);
    }
  }
  const path = pathTo(root, key);
  ctx.lines(...(key < path.at(-1) ? [4, 5] : [6, 7]));
  ctx.hit(`Certo: ${path.map((other) => `${key} ${sign(key, other)} ${other}`).join(', ')}.`);
  stage.closeSlots();
  await stage.descend(key, path, 260);
  await stage.show(insert(root, key), { ms: 420 });
  board.tint(key, 'base');
  board.tint(root.key, 'base');
  return insert(root, key);
}

async function eraseKey(ctx, stage, root, gone, help) {
  const { board } = ctx;
  const next = successor(root, gone);
  const { left, right } = find(root, gone);
  const inside = [...WALKS.in(left), ...WALKS.in(right)];
  const previous = WALKS.in(left).at(-1);
  board.tint(gone, 'bad');
  ctx.lines(11, 12, 13, 14);
  for (let found = false; !found;) {
    ctx.ask(`Apagas o ${gone}. Que chave ocupa o lugar dele?`, help > 1 ? 'Procura o sucessor: um passo à direita e depois sempre à esquerda.' : 'Usa o sucessor, como nas aulas.');
    const picked = await board.pick(WALKS.in(root).filter((key) => key !== gone));
    board.stopPicking();
    found = picked === next;
    if (picked === previous) {
      // Também dá uma BST válida, por isso não conta como erro.
      ctx.say(`O ${picked} também mantinha a ordem: é o antecessor. Aqui usa-se o sucessor, a menor chave da direita.`);
    } else if (!found && !inside.includes(picked)) {
      ctx.miss(`O ${picked} não está por baixo do ${gone}. O substituto sai da subárvore direita dele.`, 'sucessor');
    } else if (!found && picked < gone) {
      ctx.miss(`Assim, o ${previous} ficava à esquerda do ${picked}, mas ${previous} > ${picked}.`, 'sucessor');
    } else if (!found) {
      ctx.miss(`Assim, o ${next} ficava à direita do ${picked}, mas ${next} < ${picked}.`, 'sucessor');
    }
    if (!found) {
      await board.shake(picked);
      board.focus(picked);
    }
  }
  ctx.hit(`Certo: o ${next} é a menor chave à direita do ${gone}.`);
  board.tint(next, 'pivot');
  await board.wait(500);
  await erase(ctx, stage, root, gone, next);
  return remove(root, gone);
}

async function play(ctx, input, { help }) {
  const stage = setup(ctx, input, true);
  let root = build(input.keys.slice(0, input.start));
  ctx.say('');
  await stage.show(root);
  for (let index = input.start; index < input.keys.length; index += 1) {
    root = await placeKey(ctx, stage, root, input.keys[index], help);
  }
  root = await eraseKey(ctx, stage, root, input.gone, help);
  ctx.ask('A árvore continua ordenada', `Da esquerda para a direita: ${WALKS.in(root).join(', ')}.`);
}

export default {
  id: 'bst',
  title: 'Inserir e apagar numa BST',
  summary: 'Descobre onde entra cada chave e quem ocupa o lugar da que apagas.',
  watch: 'Vê como a árvore cresce, chave a chave',
  lesson: 'Inserir, procurar e apagar custam O(h), em que h é a altura da árvore.',
  code: { title: 'BST em Python', text: CODE },
  guided: [
    { help: 2, make: () => ({ keys: [50, 30, 70, 20, 40, 60, 80, 35], start: 3, gone: 30 }) },
    { help: 1, make: () => exercise(7, 3) },
  ],
  solo: () => exercise(8, 1),
  demo,
  play,
};
