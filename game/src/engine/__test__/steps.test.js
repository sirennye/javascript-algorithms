import {
  hanoiSteps, hanoiCallStacks, binarySearchSteps, partitionSteps, mergeSteps, countComparisons, raceFrames,
} from '../steps';

describe('motor de passos', () => {
  it('grava os movimentos do Hanói e a pilha de chamadas de cada um', () => {
    expect(hanoiSteps(3).map(({ disc, from, to }) => `${disc}${from}${to}`)).toEqual([
      '1AC', '2AB', '1CB', '3AC', '1BA', '2BC', '1AC',
    ]);
    [1, 2, 3, 4, 5].forEach((n) => {
      const steps = hanoiSteps(n);
      expect(steps).toHaveLength(2 ** n - 1);
      const bases = hanoiCallStacks(n).map((calls) => calls[calls.length - 1]);
      const route = ({ from, to }) => from + to;
      expect(bases.map(route)).toEqual(steps.map(route));
    });
  });

  it('grava os meios da pesquisa binária (Semana 02)', () => {
    const array = [5, 7, 8, 10, 10, 12, 14, 17, 19, 20, 25, 29];
    const { steps, found } = binarySearchSteps(array, 20);
    expect(steps.map(({ m }) => array[m])).toEqual([12, 19, 25, 20]);
    expect(found).toBe(9);
    steps.forEach(({ l, r, m }) => expect(m).toBe(Math.floor((l + r) / 2)));

    const missing = binarySearchSteps(array, 9);
    expect(missing.found).toBe(-1);
    expect(missing.end.l).toBeGreaterThan(missing.end.r);
  });

  it('grava as trocas do partition (Semana 04)', () => {
    const { pivot, moves, result } = partitionSteps([7, 2, 9, 4, 3, 8, 5]);
    expect(pivot).toBe(5);
    expect(moves).toEqual([
      { from: 1, to: 0 }, { from: 3, to: 1 }, { from: 4, to: 2 }, { from: 6, to: 3 },
    ]);
    expect(result).toEqual([2, 4, 3, 5, 9, 8, 7]);
  });

  it('grava as fusões do merge sort', () => {
    const merges = mergeSteps([6, 2, 9, 4, 7, 1]);
    expect(merges).toHaveLength(5);
    expect(merges[4].result).toEqual([1, 2, 4, 6, 7, 9]);
    merges.forEach(({
      left, right, result, picks,
    }) => {
      const heads = { left: [...left], right: [...right] };
      const merged = picks.map((side) => heads[side].shift());
      expect([...merged, ...heads.left, ...heads.right]).toEqual(result);
    });
  });

  it('sabe onde começa cada fusão', () => {
    [6, 7, 8, 9].forEach((size) => {
      const state = Array.from({ length: size }, (_, index) => (index * 5 + 3) % 11);
      const merges = mergeSteps(state);
      merges.forEach(({
        left, right, result, start,
      }) => {
        expect(state.slice(start, start + result.length)).toEqual([...left, ...right]);
        state.splice(start, result.length, ...result);
      });
      expect(state).toEqual([...state].sort((a, b) => a - b));
    });
  });

  it('filma cada ordenação com um fotograma por comparação', () => {
    const sorted = Array.from({ length: 12 }, (_, index) => index + 1);
    const inputs = [sorted, [...sorted].reverse(), [5, 12, 1, 9, 3, 7, 11, 2, 8, 4, 10, 6]];
    inputs.forEach((input) => {
      const counts = countComparisons(input);
      Object.keys(counts).forEach((name) => {
        const frames = raceFrames(name, input);
        expect(frames).toHaveLength(counts[name]);
        expect(frames[frames.length - 1].array).toEqual(sorted);
        frames.forEach(({ array }) => expect([...array].sort((a, b) => a - b)).toEqual(sorted));
      });
    });
  });

  it('conta comparações', () => {
    const sorted = Array.from({ length: 16 }, (_, index) => index + 1);
    expect(countComparisons(sorted)).toEqual({
      selection: 120, insertion: 15, merge: 32, quick: 120,
    });
  });
});
