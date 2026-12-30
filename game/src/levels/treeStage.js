import { gaps, layout } from '../engine/tree';
import { shuffle } from '../engine/exam';

export const slotId = (rank) => `lugar-${rank}`;

/** Chaves de dois algarismos, sem vizinhas demasiado próximas, para se lerem bem. */
export const randomKeys = (size) => shuffle(
  Array.from({ length: 45 }, (_, index) => 10 + index * 2 + Math.round(Math.random())),
).slice(0, size);
/** Sorteia até sair um exercício que sirva. */
export function draw(make, good) {
  let input = make();
  while (!good(input)) input = make();
  return input;
}

/** Árvore de pé sobre a placa: a raiz em cima e um andar por nível. */
export function treeStage(ctx, { size, levels }) {
  const { board } = ctx;
  const [PITCH, STEP] = board.narrow ? [1.06, size > 5 ? 1.6 : 1.2] : [1.2, 1.4];
  const half = (size / 2) * PITCH + 0.3;
  const box = { x: [-half, half], y: [0, levels * STEP + 1.7], z: [-0.6, 0.8] };
  board.frame(box, 0.2);
  board.scenery({ x: box.x, z: [-2, 1] }, { open: true });
  const place = (rank, depth, count) => ({ x: (rank - (count - 1) / 2) * PITCH, y: (levels - 1 - depth) * STEP, z: 0 });
  const spots = new Map();
  let slots = [];

  const stage = {
    /** Leva cada nó ao seu lugar nesta árvore, com os ramos atrás. */
    show(root, options) {
      const nodes = layout(root);
      const moves = nodes.map(({
        key, rank, depth, parent,
      }) => {
        const to = place(rank, depth, nodes.length);
        spots.set(key, to);
        if (!board.blocks.has(key)) board.block(key, key, to, { height: 1 });
        board.label(key, parent === null ? `${key}, raiz` : `${key}, filho ${key < parent ? 'esquerdo' : 'direito'} de ${parent}`);
        return board.move(key, to, options);
      });
      board.branches(nodes.filter(({ parent }) => parent !== null).map(({ key, parent }) => [key, parent]));
      return Promise.all(moves);
    },
    /** Chave nova, por cima da raiz. */
    bring(key) {
      board.block(key, key, { x: 0, y: levels * STEP, z: 0.4 }, { height: 1 });
      board.label(key, `${key}, chave nova`);
      board.tint(key, 'pivot');
      return board.move(key, { x: 0, y: levels * STEP, z: 0.4 }, { ms: 200 });
    },
    back: (key) => board.move(key, { x: 0, y: levels * STEP, z: 0.4 }),
    /** Encosta a chave a um nó, do lado para onde vai seguir. */
    beside(key, other, ms = 420) {
      const { x, y } = spots.get(other);
      return board.move(key, { x: x + (key < other ? -0.72 : 0.72), y: y + 0.62, z: 0.9 }, { ms });
    },
    async descend(key, path, ms) {
      for (let step = 0; step < path.length; step += 1) {
        await stage.beside(key, path[step], ms);
      }
    },
    openSlots(root) {
      const free = gaps(root);
      slots = free.map(({ rank, depth, parent }) => {
        const id = slotId(rank);
        board.block(id, '+', place(rank - 0.5, depth, free.length - 1), { height: 0.8, ghost: true });
        const side = free[rank].trail.at(-1).side === 'left' ? 'esquerda' : 'direita';
        board.label(id, `Lugar vazio à ${side} do ${parent}`);
        return id;
      });
      return free;
    },
    slotAt: (rank) => board.blocks.get(slotId(rank)).group.position.clone(),
    closeSlots() {
      const gone = slots.map((id) => board.remove(id));
      slots = [];
      return Promise.all(gone);
    },
    at: (key) => spots.get(key),
    tintAll(keys, tint) {
      keys.forEach((key) => board.tint(key, tint));
    },
  };
  return stage;
}
