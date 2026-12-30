import { build } from '../../engine/tree';
import { makeFilm } from '../film';

/**
 * Capas dos níveis e dos exames: filmes curtos, sem texto corrido. Só se vê a metade
 * central do filme (x de 120 a 360), para as peças ficarem grandes.
 */
const HEIGHT = 120;
const BEAT = 650;
const TREE = {
  y: 24, dy: 38, left: 145, right: 335, r: 16,
};

/** Barras com a base alinhada, que trocam de lugar até ficarem por ordem. */
function bars(film) {
  const values = [5, 2, 7, 4, 1, 6, 3];
  const place = (value, index) => film.box(`b${value}`, 156 + index * 28, 108 - value * 6.5, '', {
    w: 22, h: value * 13, flat: true, tone: value === index + 1 ? 'low' : 'base',
  });
  values.forEach(place);
  film.shot('', BEAT);
  for (let end = 0; end < values.length - 1; end += 1) {
    const at = values.indexOf(end + 1);
    [values[end], values[at]] = [values[at], values[end]];
    values.forEach(place);
    film.shot('', BEAT);
  }
}

/** Três hastes e os discos, do maior para o menor. */
function tower(film, discs) {
  const peg = (index) => 162 + index * 78;
  const thick = 60 / discs;
  const pegs = [Array.from({ length: discs }, (_, index) => discs - index), [], []];
  [0, 1, 2].forEach((index) => film.curve(`p${index}`, [[peg(index), 28], [peg(index), 106]], { tone: 'pivot' }));
  film.curve('base', [[126, 106], [354, 106]], { tone: 'pivot' });
  const show = () => {
    pegs.forEach((pile, index) => pile.forEach((disc, level) => {
      film.box(`d${disc}`, peg(index), 104 - thick * (level + 0.5), '', {
        w: 16 + (disc / discs) * 54, h: thick - 3, flat: true, tone: disc % 2 ? 'base' : 'low',
      });
    }));
    film.shot('', BEAT);
  };
  show();
  return (count, from, to) => {
    pegs[to].push(...pegs[from].splice(-count));
    show();
  };
}

const COVERS = {
  partition(film) {
    const ids = film.row('k', [7, 2, 9, 3, 5], { w: 38, y: 60 });
    film.tone('pivot', ids[4]);
    film.shot('', BEAT);
    [[1, 0], [3, 0], [4, 2]].forEach(([one, other]) => {
      if (one < 4) film.tone('low', ids[one]);
      film.swap(ids[one], ids[other]);
      film.shot('', BEAT);
    });
    film.tone('high', ids[0], ids[2]);
    film.shot('', BEAT);
  },
  'merge-sort': (film) => {
    const ids = [2, 6, 3, 8].map((value, index) => film.box(`m${value}`, [150, 194, 286, 330][index], 32, value));
    film.shot('', BEAT);
    [0, 2, 1, 3].forEach((from, slot) => {
      film.put(ids[from], { x: 171 + slot * 46, y: 88, tone: 'low' });
      film.shot('', BEAT);
    });
  },
  corrida: bars,
  bst(film) {
    const keys = [50, 30, 70, 40, 60];
    keys.forEach((key, index) => {
      film.tree(build(keys.slice(0, index + 1)), TREE);
      film.tone('pivot', `n${key}`);
      film.shot('', BEAT);
      film.tone('base', `n${key}`);
    });
    film.shot('', BEAT);
  },
  percursos(film) {
    film.tree(build([50, 30, 70, 20, 40]), TREE);
    film.shot('', BEAT);
    [20, 30, 40, 50, 70].forEach((key) => {
      film.tone('low', `n${key}`);
      film.shot('', BEAT);
    });
  },
  avl(film) {
    film.tree(build([10, 20, 30]), TREE);
    film.shot('', BEAT);
    film.tone('high', 'n10');
    film.shot('', 900);
    film.tree(build([20, 10, 30]), { ...TREE, y: 40 });
    film.tone('low', 'n10', 'n20', 'n30');
    film.shot('', BEAT);
  },
  'hanoi-3': (film) => {
    const move = tower(film, 3);
    [[0, 2], [0, 1], [2, 1], [0, 2], [1, 0], [1, 2], [0, 2]].forEach(([from, to]) => move(1, from, to));
  },
  'hanoi-5': (film) => {
    const move = tower(film, 5);
    move(4, 0, 1);
    move(1, 0, 2);
    move(4, 1, 2);
  },
  'hanoi-recursao': (film) => {
    const call = (n) => film.box(`c${n}`, 240, 108 - (4 - n) * 27, `hanoi(${n})`, {
      w: 120, h: 23, size: 16, flat: true, tone: 'base',
    });
    [4, 3, 2, 1].forEach((n) => {
      call(n);
      film.tone('pivot', `c${n}`);
      if (n < 4) film.tone('base', `c${n + 1}`);
      film.shot('', BEAT);
    });
    [1, 2].forEach((n) => {
      film.drop(`c${n}`);
      film.tone('pivot', `c${n + 1}`);
      film.shot('', BEAT);
    });
  },
  'pesquisa-binaria': (film) => {
    const ids = film.row('k', [5, 8, 12, 17, 20, 25, 29], { w: 28, gap: 4, y: 60 });
    film.shot('', BEAT);
    [[3, [0, 1, 2, 3]], [5, [5, 6]]].forEach(([middle, out]) => {
      film.tone('pivot', ids[middle]);
      film.shot('', BEAT);
      film.tone('dim', out.map((index) => ids[index]));
      film.shot('', BEAT);
    });
    film.tone('low', ids[4]);
    film.shot('', BEAT);
  },
  exame(film) {
    const ids = ['a', 'b', 'c'].map((name, index) => film.box(name, 180 + index * 60, 84, name, { w: 46 }));
    film.text('ask', 240, 32, '?', { size: 44, tone: 'pivot' });
    film.shot('', BEAT);
    ids.slice(0, 2).forEach((id, index) => {
      if (index) film.tone('base', ids[index - 1]);
      film.tone('pivot', id);
      film.shot('', BEAT);
    });
    film.box('b', 240, 84, '✓', { w: 46, tone: 'low' });
    film.shot('', BEAT);
  },
  /** Crescimento de log n, n e n². */
  'exame-1': (film) => {
    film.curve('axes', [[136, 12], [136, 106], [348, 106]], { tone: 'dim' });
    const steps = Array.from({ length: 21 }, (_, index) => index / 20);
    [
      ['low', 'log n', 320, 62, (t) => Math.log2(1 + t * 20) * 6.5, 1],
      ['pivot', 'n', 326, 24, (t) => t * 84, 0.88],
      ['high', 'n²', 216, 22, (t) => t * t * 400, 0.47],
    ].forEach(([tone, name, x, y, grow, end]) => {
      const points = steps.map((t) => [136 + t * end * 200, 106 - grow(t * end)]);
      film.curve(name, points, { tone, reveal: 0 });
      film.shot('', 120);
      film.put(name, { reveal: 1 });
      film.text(`t${name}`, x, y, name, { tone, size: 18 });
      film.shot('', BEAT);
    });
  },
  'exame-4': (film) => {
    [[150, 3], [330, 9]].forEach(([x, value]) => film.box(`l${value}`, x, 34, value));
    film.link('go', 'l3', 'l9');
    film.shot('', BEAT);
    film.box('l5', 240, 92, 5, { tone: 'pivot' });
    film.shot('', BEAT);
    film.link('out', 'l5', 'l9', { tone: 'pivot' });
    film.shot('', BEAT);
    film.drop('go');
    film.link('in', 'l3', 'l5', { tone: 'pivot' });
    film.shot('', BEAT);
  },
  'exame-5': (film) => {
    film.curve('cup', [[144, 14], [144, 110], [204, 110], [204, 14]], { tone: 'pivot' });
    film.curve('up', [[226, 40], [356, 40]], { tone: 'pivot' });
    film.curve('down', [[226, 84], [356, 84]], { tone: 'pivot' });
    film.shot('', 300);
    [1, 2, 3].forEach((value) => {
      film.box(`s${value}`, 174, 122 - value * 30, value, {
        w: 46, h: 25, size: 17, flat: true,
      });
      film.box(`q${value}`, 370 - value * 40, 62, value, { w: 32, h: 32 });
      film.shot('', BEAT);
    });
    film.tone('low', 's3', 'q1');
    film.shot('', BEAT);
    film.drop('s3', 'q1');
    film.shot('', BEAT);
  },
  'exame-7': (film) => {
    const spots = [[240, 22], [188, 60], [292, 60], [156, 100], [220, 100]];
    spots.forEach(([x, y], index) => film.dot(`a${index}`, x, y, '', { r: 16, opacity: 0 }));
    [[0, 1], [0, 2], [1, 3], [1, 4]].forEach(([from, to]) => film.link(`${from}-${to}`, `a${from}`, `a${to}`, { arrow: false }));
    [3, 5, 9, 8, 2].forEach((value, index) => film.dot(`h${value}`, ...spots[index], value, { r: 16 }));
    film.tone('pivot', 'h2');
    film.shot('', BEAT);
    [5, 3].forEach((parent) => {
      film.swap('h2', `h${parent}`);
      film.shot('', BEAT);
    });
    film.tone('low', 'h2');
    film.shot('', BEAT);
  },
  'exame-8': (film) => {
    const x = (slot) => 156 + slot * 42;
    [0, 1, 2, 3, 4].forEach((slot) => film.box(`g${slot}`, x(slot), 70, '', {
      w: 36, h: 36, flat: true, tone: 'ghost', sub: String(slot),
    }));
    film.box('k12', x(2), 70, 12, { w: 32, h: 32, flat: true });
    film.box('k17', x(2), 20, 17, {
      w: 32, h: 32, flat: true, tone: 'pivot',
    });
    film.shot('', BEAT);
    film.tone('high', 'k12');
    film.shot('', BEAT);
    film.tone('base', 'k12');
    film.put('k17', { x: x(3) });
    film.shot('', BEAT);
    film.put('k17', { y: 70, tone: 'low' });
    film.shot('', BEAT);
  },
  'exame-9': (film) => {
    film.graph({
      0: [146, 60], 1: [212, 26], 2: [212, 94], 3: [276, 60], 4: [336, 60],
    }, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]], { r: 16 });
    [[0], [1, 2], [3], [4]].forEach((wave) => {
      film.tone('pivot', wave.map((node) => `g${node}`));
      film.shot('', BEAT);
      film.tone('low', wave.map((node) => `g${node}`));
    });
    film.shot('', BEAT);
  },
  'exame-10': (film) => {
    const rows = [[0, 0, 4, 0], [7, 0, 0, 0], [0, 0, 0, 2], [0, 5, 0, 0]];
    film.grid('m', rows, {
      x: 186, y: 20, w: 23, tone: (value) => (value ? 'pivot' : 'dim'),
    });
    const full = rows.flatMap((row, i) => row.map((value, j) => value && `m${i},${j}`)).filter(Boolean);
    film.shot('', BEAT);
    full.forEach((id, index) => {
      film.put(id, { x: 312, y: 20 + index * 27, tone: 'low' });
      film.shot('', BEAT);
    });
  },
};

export const coverOf = (id) => makeFilm({ height: HEIGHT, draw: COVERS[id] });
