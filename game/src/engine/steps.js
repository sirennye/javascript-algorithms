/* eslint-disable max-classes-per-file */
/**
 * Motor de passos: corre os algoritmos verdadeiros de src/ e grava o que eles
 * fazem, para o jogo comparar com a jogada. Nenhum algoritmo é reescrito aqui.
 */
import Stack from '../../../src/data-structures/stack/Stack';
import hanoiTower from '../../../src/algorithms/uncategorized/hanoi-tower/hanoiTower';
import binarySearch from '../../../src/algorithms/search/binary-search/binarySearch';
import QuickSortInPlace from '../../../src/algorithms/sorting/quick-sort/QuickSortInPlace';
import MergeSort from '../../../src/algorithms/sorting/merge-sort/MergeSort';
import InsertionSort from '../../../src/algorithms/sorting/insertion-sort/InsertionSort';
import SelectionSort from '../../../src/algorithms/sorting/selection-sort/SelectionSort';

/** Movimentos de hanoiTower() de A para C: [{ disc, from, to }]. */
export function hanoiSteps(numberOfDiscs) {
  const steps = [];
  let moving = null;

  class Pole extends Stack {
    constructor(name) {
      super();
      this.name = name;
    }

    pop() {
      moving = { disc: super.pop(), from: this.name };
      return moving.disc;
    }

    push(disc) {
      super.push(disc);
      // Sem disco no ar, o push é só a montagem inicial da torre.
      if (moving) steps.push({ ...moving, to: this.name });
      moving = null;
    }
  }

  hanoiTower({
    numberOfDiscs,
    moveCallback: () => {},
    fromPole: new Pole('A'),
    withPole: new Pole('B'),
    toPole: new Pole('C'),
  });
  return steps;
}

/** Pilha de chamadas ativa em cada movimento, da chamada inicial ao caso base. */
export function hanoiCallStacks(numberOfDiscs) {
  const stacks = [];
  const visit = (n, from, via, to, parents) => {
    const calls = [...parents, { n, from, to }];
    if (n === 1) {
      stacks.push(calls);
      return;
    }
    visit(n - 1, from, to, via, calls);
    visit(1, from, via, to, calls);
    visit(n - 1, via, from, to, calls);
  };
  visit(numberOfDiscs, 'A', 'B', 'C', []);
  return stacks;
}

/** Índices m visitados por binarySearch(), com os limites l e r de cada passo. */
export function binarySearchSteps(array, target) {
  const visited = [];
  const items = array.map((value, index) => ({ value, index }));
  const found = binarySearch(items, { value: target }, (a, b) => {
    // Cada m é comparado duas vezes (igual e menor); só interessa a primeira.
    if (visited[visited.length - 1] !== a.index) visited.push(a.index);
    return a.value - b.value;
  });

  let l = 0;
  let r = array.length - 1;
  const steps = visited.map((m) => {
    const step = { l, r, m };
    if (array[m] < target) l = m + 1;
    else r = m - 1;
    return step;
  });
  return { steps, found, end: { l, r } };
}

/**
 * Primeiro partition do quicksort (pivô à direita).
 * moves: trocas por ordem, { from, to }, incluindo as que deixam o elemento no lugar.
 */
export function partitionSteps(array) {
  const partitions = [];
  let written = [];

  const watched = new Proxy([...array], {
    set(target, key, value) {
      const list = target;
      list[key] = value;
      written.push(Number(key));
      if (written.length === 2) {
        const [to, from] = written;
        const current = partitions[partitions.length - 1];
        current.moves.push({ from, to });
        current.result = [...list];
        written = [];
      }
      return true;
    },
  });

  const sorter = new QuickSortInPlace({
    visitingCallback: (pivot) => partitions.push({ pivot, moves: [], result: null }),
  });
  // recursiveCall = true evita a cópia, para as trocas passarem pelo Proxy.
  sorter.sort(watched, 0, array.length - 1, true);
  return partitions[0];
}

/** Fusões do merge sort, por ordem: { left, right, result, picks } (picks: 'left' | 'right'). */
export function mergeSteps(array) {
  const merges = [];

  class WatchedMergeSort extends MergeSort {
    mergeSortedArrays(left, right) {
      const picks = [];
      const wrap = (side) => (value) => ({ value, side });
      const picker = new MergeSort({
        compareCallback: (a, b) => a.value - b.value,
        visitingCallback: (item) => picks.push(item.side),
      });
      picker.mergeSortedArrays(left.map(wrap('left')), right.map(wrap('right')));

      const result = super.mergeSortedArrays(left, right);
      merges.push({
        left, right, result, picks,
      });
      return result;
    }
  }

  new WatchedMergeSort().sort(array);

  // Onde começa cada fusão no array, pela mesma ordem em que o merge sort as faz.
  const starts = [];
  const visit = (start, length) => {
    if (length < 2) return;
    const half = Math.floor(length / 2);
    visit(start, half);
    visit(start + half, length - half);
    starts.push(start);
  };
  visit(0, array.length);
  return merges.map((merge, index) => ({ ...merge, start: starts[index] }));
}

const SORTERS = {
  selection: SelectionSort,
  insertion: InsertionSort,
  merge: MergeSort,
  quick: QuickSortInPlace,
};

/** Número de comparações entre elementos que cada ordenação faz para este array. */
export function countComparisons(array) {
  return Object.fromEntries(Object.entries(SORTERS).map(([name, Sorter]) => {
    let count = 0;
    let previous = [];
    new Sorter({
      compareCallback: (a, b) => {
        // Um "<=" chama o comparador duas vezes seguidas com o mesmo par.
        if (a !== previous[0] || b !== previous[1]) count += 1;
        previous = [a, b];
        return a - b;
      },
    }).sort(array);
    return [name, count];
  }));
}

/**
 * Filme de uma ordenação: um fotograma por comparação, { array, hot }.
 * As comparações vêm dos algoritmos de src/; hot são os dois valores comparados.
 */
export function raceFrames(name, input) {
  const frames = [];
  const state = [...input];
  const add = (...hot) => frames.push({ array: [...state], hot });
  const swap = (a, b) => { [state[a], state[b]] = [state[b], state[a]]; };

  if (name === 'merge') {
    mergeSteps(input).forEach(({
      left, right, picks, result, start,
    }) => {
      const heads = { left: [...left], right: [...right] };
      const output = [];
      picks.forEach((side, index) => {
        const hot = [heads.left[0], heads.right[0]];
        output.push(heads[side].shift());
        const now = index === picks.length - 1 ? result : [...output, ...heads.left, ...heads.right];
        state.splice(start, now.length, ...now);
        add(...hot);
      });
    });
    return frames;
  }

  if (name === 'quick') {
    // recursiveCall = true ordena este mesmo array, por isso cada fotograma vê o estado real.
    new QuickSortInPlace({
      compareCallback: (a, b) => {
        add(a, b);
        return a - b;
      },
    }).sort(state, 0, state.length - 1, true);
    add();
    // O fotograma mostra o array depois da comparação.
    return frames.slice(0, -1).map(({ hot }, index) => ({ hot, array: frames[index + 1].array }));
  }

  let pass = 0;
  let seen = 0;
  new SORTERS[name]({
    compareCallback: (a, b) => {
      if (name === 'insertion') {
        if (a < b) swap(state.indexOf(a), state.indexOf(b));
      } else {
        seen += 1;
        if (seen === input.length - 1 - pass) {
          swap(pass, state.indexOf(Math.min(a, b)));
          pass += 1;
          seen = 0;
        }
      }
      add(a, b);
      return a - b;
    },
  }).sort(input);
  return frames;
}
