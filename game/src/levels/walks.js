import {
  WALKS, build, find, height, layout,
} from '../engine/tree';
import { draw, randomKeys, treeStage } from './treeStage';

const CODE = `
def walk(node):
    if node is None:
        return
    # pré-ordem: visita aqui
    walk(node.left)
    # em ordem: visita aqui
    walk(node.right)
    # pós-ordem: visita aqui
`;
const ORDERS = {
  pre: { name: 'pré-ordem', rule: 'raiz, esquerda, direita', line: 4 },
  in: { name: 'em ordem', rule: 'esquerda, raiz, direita', line: 6 },
  post: { name: 'pós-ordem', rule: 'esquerda, direita, raiz', line: 8 },
};

const randomTree = (size) => draw(() => randomKeys(size), (keys) => {
  const root = build(keys);
  return height(root) === 4 && root.left && root.right;
});
const setup = (ctx, { keys }) => {
  const root = build(keys);
  const stage = treeStage(ctx, { size: keys.length, levels: height(root) });
  return { root, stage };
};

/** Paragens da recursão: chega ao nó, volta da esquerda e volta da direita. */
const tour = (node) => (node ? [
  { key: node.key, moment: 'pre' }, ...tour(node.left), { key: node.key, moment: 'in' }, ...tour(node.right), { key: node.key, moment: 'post' },
] : []);
/** A luz passa à esquerda, por baixo e à direita de cada nó. */
const OFFSET = { pre: [-0.72, 0.6], in: [0, 0.12], post: [0.72, 0.6] };

async function demo(ctx, input) {
  const { board } = ctx;
  const { root, stage } = setup(ctx, input);
  await stage.show(root);
  const orders = input.order ? [input.order] : ['pre', 'in', 'post'];
  for (let index = 0; index < orders.length; index += 1) {
    const order = orders[index];
    const { name, rule, line } = ORDERS[order];
    const seen = [];
    stage.tintAll(input.keys, 'base');
    ctx.lines(line);
    ctx.say(`${name[0].toUpperCase()}${name.slice(1)}: ${rule}.${index ? ' O caminho é o mesmo, muda o momento da visita.' : ''}`);
    await ctx.beat(1700);
    const stops = tour(root);
    for (let step = 0; step < stops.length; step += 1) {
      const { key, moment } = stops[step];
      const { x, y } = stage.at(key);
      const [dx, dy] = OFFSET[moment];
      await board.spark({ x: x + dx, y: y + dy }, index ? 170 : 260);
      if (moment === order) {
        seen.push(key);
        board.tint(key, 'low');
        ctx.say(`${name[0].toUpperCase()}${name.slice(1)}: ${seen.join(', ')}`);
        await ctx.beat(index ? 200 : 380);
      }
    }
    await ctx.beat(1500);
  }
}

/** Porque é que ainda não é a vez deste nó. */
function reason(root, order, picked, seen) {
  const { left, right } = find(root, picked);
  const missing = (side) => WALKS.in(side).filter((key) => !seen.includes(key));
  if (order !== 'pre' && missing(left).length) return `Antes do ${picked} falta a subárvore esquerda dele.`;
  if (order === 'post' && missing(right).length) return `Antes do ${picked} falta a subárvore direita dele: em pós-ordem a raiz é a última.`;
  const { parent } = layout(root).find(({ key }) => key === picked);
  if (order === 'pre' && !seen.includes(parent)) return `Antes do ${picked} vem o pai, ${parent}: em pré-ordem a raiz é a primeira.`;
  return `Há outra subárvore, mais à esquerda, que se percorre antes do ${picked}.`;
}

async function play(ctx, input, { help }) {
  const { board } = ctx;
  const { root, stage } = setup(ctx, input);
  const { name, rule, line } = ORDERS[input.order];
  const order = WALKS[input.order](root);
  const seen = [];
  ctx.say('');
  await stage.show(root);
  ctx.lines(line);
  while (seen.length < order.length) {
    ctx.ask(`Percurso ${name}: que nó vem a seguir?`, `${help > 1 ? `Regra: ${rule}. ` : ''}${seen.length ? `Até agora: ${seen.join(', ')}.` : 'Toca no primeiro nó a visitar.'}`);
    const picked = await board.pick(order.filter((key) => !seen.includes(key)));
    board.stopPicking();
    if (picked === order[seen.length]) {
      seen.push(picked);
      board.tint(picked, 'low');
      const { x, y } = stage.at(picked);
      ctx.hit(`Certo: ${picked}.`);
      await board.spark({ x, y: y + 1.3 }, 260);
    } else {
      const before = board.blocks.get(picked).tint;
      ctx.miss(reason(root, input.order, picked, seen), 'percurso');
      board.tint(picked, 'bad');
      await board.shake(picked);
      await board.wait(700);
      board.tint(picked, before);
    }
  }
  ctx.ask(`Percurso ${name} completo`, `${order.join(', ')}.`);
}

export default {
  id: 'percursos',
  title: 'Percorrer uma árvore',
  summary: 'Visita os nós em pré-ordem, em ordem e em pós-ordem.',
  watch: 'Vê a mesma volta à árvore, com três momentos de visita',
  lesson: 'Os três percursos passam pelos mesmos sítios. Só muda o momento em que o nó é visitado.',
  code: { title: 'Percursos em Python', text: CODE },
  watchInput: () => ({ keys: [50, 30, 70, 20, 40, 60, 80] }),
  guided: [
    { help: 2, make: () => ({ keys: [50, 30, 70, 20, 40, 60, 80], order: 'in' }) },
    { help: 2, make: () => ({ keys: randomTree(6), order: 'pre' }) },
    { help: 1, make: () => ({ keys: randomTree(6), order: 'post' }) },
  ],
  solo: () => ({ keys: randomTree(8), order: ['pre', 'post'][Math.floor(Math.random() * 2)] }),
  demo,
  play,
};
