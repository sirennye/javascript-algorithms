import BinarySearchTree from '../../../../src/data-structures/tree/binary-search-tree/BinarySearchTree';
import { shuffle } from '../exam';
import {
  WALKS, avlInsert, build, factor, find, gapOf, gaps, insert, layout, remove,
} from '../tree';

const random = (size) => shuffle(Array.from({ length: 90 }, (_, index) => index + 10)).slice(0, size);
const shape = (node) => (node ? [node.key ?? node.value, shape(node.left), shape(node.right)] : null);
const runs = Array.from({ length: 60 }, () => random(9));

describe('árvores', () => {
  it('insere e apaga como a BinarySearchTree do repositório', () => {
    runs.forEach((keys) => {
      const real = new BinarySearchTree();
      keys.forEach((key) => real.insert(key));
      expect(shape(build(keys))).toEqual(shape(real.root));
      const [, target] = keys;
      const smaller = remove(build(keys), target);
      real.remove(target);
      expect(shape(smaller)).toEqual(shape(real.root));
      expect(WALKS.in(smaller)).toEqual(keys.filter((key) => key !== target).sort((a, b) => a - b));
    });
  });

  it('o lugar vazio é o sítio onde a chave entra', () => {
    runs.forEach(([key, ...keys]) => {
      const root = build(keys);
      const free = gaps(root)[gapOf(root, key)];
      const node = layout(insert(root, key)).find((item) => item.key === key);
      expect([node.parent, node.depth]).toEqual([free.parent, free.depth]);
      expect(free.trail.every(({ key: other, side }) => (key < other) === (side === 'left'))).toBe(true);
    });
  });

  it('a AVL fica sempre equilibrada e ordenada', () => {
    const kinds = new Set();
    runs.forEach((keys) => {
      let root = null;
      keys.forEach((key) => {
        const step = avlInsert(root, key);
        if (step.kind) {
          kinds.add(step.kind);
          expect(Math.abs(factor(find(step.placed, step.at)))).toBe(2);
          step.stages.forEach((stage) => expect(WALKS.in(stage)).toEqual(WALKS.in(step.placed)));
        }
        root = step.root;
        WALKS.in(root).forEach((other) => expect(Math.abs(factor(find(root, other)))).toBeLessThan(2));
      });
      expect(WALKS.in(root)).toEqual([...keys].sort((a, b) => a - b));
    });
    expect([...kinds].sort()).toEqual(['LL', 'LR', 'RL', 'RR']);
  });

  it('dá os casos das fichas', () => {
    expect(avlInsert(build([30, 10]), 20)).toMatchObject({ kind: 'LR', at: 30, root: { key: 20 } });
    const root = [10, 20, 30, 40, 50, 25].reduce((tree, key) => avlInsert(tree, key).root, null);
    expect(WALKS.pre(root)).toEqual([30, 20, 10, 25, 40, 50]);
  });
});
