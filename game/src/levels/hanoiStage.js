import { LatheGeometry, Mesh, Vector2 } from 'three';
import {
  onFloor, rounded, solid, sticker, textTexture,
} from '../scene/board';
import { COLORS } from '../scene/kit';

export const POLES = ['A', 'B', 'C'];
const INK = '#08372a';
const top = (pile) => pile[pile.length - 1];

/** Disco com furo e arestas redondas. */
function ring(radius, height, material) {
  const soft = 0.07;
  const corner = (x, y, from) => [0, 1, 2, 3].map((step) => {
    const angle = from + (step / 3) * (Math.PI / 2);
    return new Vector2(x + Math.cos(angle) * soft, y + Math.sin(angle) * soft);
  });
  const mesh = new Mesh(new LatheGeometry([
    new Vector2(0.13, 0),
    ...corner(radius - soft, soft, -Math.PI / 2),
    ...corner(radius - soft, height - soft, 0),
    new Vector2(0.13, height),
    new Vector2(0.13, 0),
  ], 64), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Três hastes na placa. `piles` diz que discos há em cada uma, do fundo para o topo.
 * Com `calls`, sobra espaço para a pilha de chamadas: ao lado, ou por cima nos ecrãs estreitos.
 */
export function hanoiStage({ board }, { discs, piles, calls = false }) {
  const { narrow } = board;
  const radius = (disc) => 0.66 + disc * (discs > 3 ? 0.18 : 0.24);
  const widest = radius(discs);
  const thick = discs > 3 ? 0.44 : 0.52;
  const gap = widest * 2 + 0.24;
  const rod = discs * thick + 0.75;
  const floor = 0.16;
  const high = rod + floor + 0.12;
  const [plate, step] = narrow ? [6.4, 0.78] : [4.3, 0.76];
  const beside = calls && !narrow;
  const x = (name) => (POLES.indexOf(name) - 1) * gap - (beside ? plate / 2 + 0.3 : 0);
  const end = gap * 1.5;
  const box = {
    x: beside ? [x('A') - gap / 2, x('C') + gap / 2 + plate + 0.7] : [-end, end],
    y: [0, high + thick + (calls && narrow ? discs * step + 0.8 : 0)],
    z: [-widest, widest + 1.1],
  };
  board.frame(box, 0.4);
  board.scenery(box, { open: true });

  POLES.forEach((name) => {
    board.kit.slab('matte', COLORS.dark, [gap * 0.95, 0.1, widest * 2 + 0.3], [x(name), 0.05, 0], 0.04);
    board.kit.slab('metal', COLORS.gold, [gap * 0.88, 0.1, widest * 2 + 0.1], [x(name), 0.1, 0], 0.04);
    const letter = onFloor(sticker(textTexture(name, { size: 190 }), 0.95, 0.95));
    letter.position.set(x(name), 0.04, widest + 0.68);
    board.world.add(letter);
    const material = solid(COLORS.gold, { metalness: 0.9, roughness: 0.3 });
    const post = rounded(0.24, rod, 0.24, material, 0.1);
    post.position.y = floor + rod / 2;
    board.piece(name, {
      at: { x: x(name) },
      height: rod,
      parts: [post],
      material,
      corners: () => [-1, 1].flatMap((side) => [0, high].map((y) => [x(name) + (side * gap) / 2, y, widest])),
    });
  });

  const spot = (name, level) => ({ x: x(name), y: floor + level * thick });
  const describe = () => POLES.forEach((name) => {
    const down = [...piles[name]].reverse().join(', ');
    const what = piles[name].length > 1 ? `discos ${down}, do topo para o fundo` : `disco ${down}`;
    board.name(name, `${name}: ${down || 'vazia'}`, `Haste ${name}: ${down ? what : 'vazia'}`);
  });
  POLES.forEach((name) => piles[name].forEach((disc, level) => {
    const material = solid(disc % 2 ? '#d3efe3' : '#ff9d7a', { roughness: 0.28 });
    const number = sticker(textTexture(disc, { color: INK, size: 200 }), thick * 1.05, thick * 1.05);
    number.position.set(0, thick / 2, radius(disc) + 0.01);
    board.piece(`disco-${disc}`, {
      value: disc,
      at: spot(name, level),
      height: thick,
      parts: [ring(radius(disc), thick - 0.03, material), number],
      material,
      tint: disc % 2 ? 'base' : 'high',
      fall: 3,
    });
  }));
  describe();

  let plates = 0;
  const stage = {
    piles,
    top: (name) => top(piles[name]),
    /** Levanta o disco do topo, para se ver o que está escolhido. */
    raise: (name) => board.move(`disco-${top(piles[name])}`, { y: high }, { ms: 240 }),
    lower: (name) => board.move(`disco-${top(piles[name])}`, spot(name, piles[name].length - 1), { ms: 220 }),
    carry(from, to, ms) {
      const disc = piles[from].pop();
      piles[to].push(disc);
      describe();
      return board.hop(`disco-${disc}`, spot(to, piles[to].length - 1), high, { ms, size: radius(disc) });
    },
    /** Pousa o disco escolhido onde estava e mostra que a jogada não vale. */
    async refuse(name) {
      const id = `disco-${top(piles[name])}`;
      const before = board.blocks.get(id).tint;
      board.tint(id, 'bad');
      await board.shake(id);
      await stage.lower(name);
      board.tint(id, before);
    },
    /** Pilha de chamadas: a mais recente fica em cima, a dourado. */
    async calls(texts) {
      const same = texts.findIndex((text, index) => stage.shown[index] !== text);
      const keep = same < 0 ? texts.length : same;
      while (plates > keep) {
        plates -= 1;
        await board.remove(`chamada-${plates}`);
      }
      stage.shown = [...texts];
      for (; plates < texts.length; plates += 1) {
        const material = solid('#d3efe3', { roughness: 0.4 });
        const tall = step - 0.08;
        const body = rounded(plate, tall, 0.5, material, 0.08);
        body.position.y = tall / 2;
        const text = sticker(
          textTexture(texts[plates], {
            color: INK, size: 98, width: 1024, height: 160,
          }),
          plate * 0.96,
          (plate * 0.96 * 160) / 1024,
        );
        text.position.set(0, tall / 2, 0.26);
        board.piece(`chamada-${plates}`, {
          value: texts[plates],
          at: narrow
            ? { x: 0, y: high + thick + 0.7 + plates * step, z: 0 }
            : { x: x('C') + gap / 2 + 0.5 + plate / 2, y: 0.12 + plates * step, z: 0.4 },
          height: tall,
          parts: [body, text],
          material,
          tint: 'base',
          fall: 1.4,
        });
      }
      texts.forEach((text, index) => board.tint(`chamada-${index}`, index === texts.length - 1 ? 'pivot' : 'base'));
    },
    shown: [],
  };
  if (beside) {
    const at = [x('C') + gap / 2 + 0.5 + plate / 2, 0.05, 0.4];
    board.kit.slab('matte', COLORS.dark, [plate + 0.3, 0.1, 1], at, 0.04);
  }
  return stage;
}

/**
 * Pede uma jogada: a haste de origem e a de destino. Tocar outra vez na origem pousa o disco.
 * `pick(ids)` espera pelo toque; se devolver null, a jogada é abandonada.
 */
export async function askMove({ board }, stage, { pick, question, focus }) {
  const full = () => POLES.filter((name) => stage.piles[name].length);
  const wait = (ids, near) => {
    const picked = pick(ids);
    if (near && ids.includes(near)) board.focus(near);
    return picked;
  };
  let near = focus;
  for (;;) {
    question();
    const from = await wait(full(), near);
    if (!from) return null;
    await stage.raise(from);
    question(stage.top(from));
    const to = await wait(POLES, from);
    if (to && to !== from) return { from, to };
    await stage.lower(from);
    if (!to) return null;
    near = from;
  }
}

/** Torre completa na primeira haste. */
export const newTower = (discs, start = 'A') => ({
  A: [], B: [], C: [], [start]: Array.from({ length: discs }, (_, index) => discs - index),
});
