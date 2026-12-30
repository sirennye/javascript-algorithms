import { shuffle } from '../engine/exam';
import { raceFrames } from '../engine/steps';
import { h } from '../ui/dom';
import { voice } from '../ui/sound';

const NAMES = {
  selection: 'Selection sort', insertion: 'Insertion sort', merge: 'Merge sort', quick: 'Quicksort',
};
const RUNNERS = Object.keys(NAMES);
const SIZE = 32;
const RACE_TIME = 8000;
const sorted = Array.from({ length: SIZE }, (_, index) => index + 1);

const RACES = [
  {
    title: 'Array baralhado',
    make: () => shuffle(sorted),
    why: 'Num array baralhado, o merge sort e o quicksort fazem cerca de n log n comparações. Os outros dois são O(n²).',
  },
  {
    title: 'Array já ordenado',
    make: () => [...sorted],
    why: 'O insertion sort só confirma que cada elemento está no sítio: n − 1 comparações. Para o quicksort com pivô à direita, este é o pior caso.',
  },
  {
    title: 'Array por ordem inversa',
    make: () => [...sorted].reverse(),
    why: 'Pior caso do insertion sort e do quicksort com pivô à direita. O merge sort divide sempre ao meio, por isso não se ressente.',
  },
  {
    title: 'Array quase ordenado',
    make: () => {
      const array = [...sorted];
      [4, 13, 22, 28].forEach((at) => { [array[at], array[at + 1]] = [array[at + 1], array[at]]; });
      return array;
    },
    why: 'O insertion sort aproveita a ordem que já existe: cada elemento anda uma casa, no máximo.',
  },
];

async function play(ctx, races) {
  const { board } = ctx;
  for (let round = 0; round < races.length; round += 1) {
    const { title, make, why } = races[round];
    const array = make();
    board.clear();
    board.sound = voice;
    // Em ecrãs estreitos sobra altura: barras mais altas e mais espaço para os nomes.
    const narrow = board.element.clientWidth < 600;
    const height = narrow ? 4.6 : 2.4;
    const [back, front, depth] = narrow ? [-4, 4.6, 3] : [-3, 2.2, 2.1];
    const box = { x: [-6.7, 6.7], y: [0, height], z: [back - 0.5, front + depth + 0.2] };
    board.frame(box, 0.85);
    board.scenery(box, { open: true });
    ctx.ask(`${title}: quem acaba com menos comparações?`, `Corrida ${round + 1} de ${races.length}, com ${SIZE} elementos. O quicksort usa o pivô à direita. Toca na tua aposta.`);
    ctx.say('');

    const lanes = RUNNERS.map((name, index) => {
      const x = index % 2 ? 3.4 : -3.4;
      const z = index < 2 ? back : front;
      const show = board.bars({
        x, z, width: 6.2, count: SIZE, height,
      });
      show(array);
      const count = h('span', { class: 'count' }, 'Apostar');
      const button = h('button', { type: 'button', class: 'lane', 'data-name': name }, h('span', {}, h('b', {}, NAMES[name]), count));
      board.spot(button, () => [-3.2, 3.2].flatMap((dx) => [[height, -0.3], [0, depth]].map(
        ([y, dz]) => [x + dx, y, z + dz],
      )));
      return {
        name, frames: raceFrames(name, array), show, count, button,
      };
    });
    const least = Math.min(...lanes.map(({ frames }) => frames.length));
    const most = Math.max(...lanes.map(({ frames }) => frames.length));

    const bet = await new Promise((resolve) => {
      lanes.forEach(({ name, button }) => button.addEventListener('click', () => resolve(name), { once: true }));
    });
    lanes.forEach(({ button, name }) => {
      button.disabled = true;
      button.classList.toggle('bet', name === bet);
    });
    ctx.say('Cada algoritmo faz uma comparação de cada vez, ao mesmo ritmo. Ouves o algoritmo em que apostaste.');

    // Uma comparação por instante para todos: a pista para quando o array fica ordenado.
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shown = new Map();
    let quiet = 0;
    await board.tween(calm ? 1 : RACE_TIME, (t) => lanes.forEach(({
      name, frames, show, count, button,
    }) => {
      const at = Math.max(1, Math.min(frames.length, Math.ceil(t * most)));
      if (shown.get(name) === at) return;
      shown.set(name, at);
      const over = at === frames.length;
      const first = over && frames.length === least;
      const { array: now, hot } = frames[at - 1];
      let tint = 'base';
      if (over) tint = first ? 'pivot' : 'low';
      // Só se ouve a aposta, e no máximo uma nota a cada 50 ms: os quatro juntos eram ruído.
      if (name === bet && hot.length && !calm && performance.now() - quiet > 50) {
        quiet = performance.now();
        board.sound.blip(hot[hot.length - 1] / SIZE);
      }
      show(now, { hot: over ? [] : hot, tint });
      count.textContent = `${at} comparações`;
      button.classList.toggle('won', first);
    }));

    const winners = lanes.filter(({ frames }) => frames.length === least).map(({ name }) => name);
    if (winners.includes(bet)) ctx.hit(`Aposta certa, com ${least} comparações. ${why}`);
    else ctx.miss(`Ganhou o ${NAMES[winners[0]]}, com ${least} comparações. ${why}`, 'pior-caso');
    if (round < races.length - 1) await ctx.choose('Próxima corrida');
  }
}

export default {
  id: 'corrida',
  sound: true,
  title: 'A corrida das ordenações',
  summary: 'Aposta em quem ordena com menos comparações e vê os quatro algoritmos a correr.',
  lesson: 'O melhor algoritmo depende dos dados. Olha para o array antes de escolher.',
  soloName: 'Apostar',
  allowed: 0,
  guided: [],
  solo: () => shuffle(RACES).slice(0, 3),
  play,
};
