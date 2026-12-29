import hanoiPuzzle from './levels/hanoiPuzzle';
import hanoiRecursion from './levels/hanoiRecursion';
import binarySearch from './levels/binarySearch';
import partition from './levels/partition';
import mergeSort from './levels/mergeSort';
import race from './levels/race';

/** Os mundos seguem a ordem das aulas. Os que não têm níveis já têm exame. */
export const WORLDS = [
  {
    id: 1, name: 'Complexidade e correção', weeks: 'Semanas 1 e 3', themes: ['complexidade', 'correção'], levels: [],
  },
  {
    id: 2,
    name: 'Recursão',
    weeks: 'Semana 2',
    themes: ['recursão'],
    levels: [
      hanoiPuzzle({ id: 'hanoi-3', title: '3 discos, 7 movimentos', discs: 3 }),
      hanoiRecursion,
      binarySearch,
      hanoiPuzzle({ id: 'hanoi-5', title: 'Desafio: 5 discos, 31 movimentos', discs: 5 }),
    ],
  },
  {
    id: 3, name: 'Ordenação', weeks: 'Semana 4', themes: ['ordenação'], levels: [partition, mergeSort, race],
  },
  {
    id: 4, name: 'Listas ligadas', weeks: 'Semana 5', themes: ['listas'], levels: [],
  },
  {
    id: 5, name: 'Pilhas e filas', weeks: 'Semana 8', themes: ['pilhas e filas'], levels: [],
  },
  {
    id: 6, name: 'BST e AVL', weeks: 'Semanas 6 e 7', themes: ['BST', 'AVL'], levels: [],
  },
  {
    id: 7, name: 'Heaps', weeks: 'Semana 8', themes: ['heaps'], levels: [],
  },
  {
    id: 8, name: 'Dispersão', weeks: 'Semana 9', themes: ['dispersão', 'Java'], levels: [],
  },
  {
    id: 9, name: 'Grafos', weeks: 'Semanas 10 e 11', themes: ['grafos', 'caminhos mais curtos'], levels: [],
  },
  {
    id: 10, name: 'Matrizes esparsas e compressão', weeks: 'Semana 12', themes: ['matrizes esparsas', 'compressão'], levels: [],
  },
];

export const findLevel = (id) => {
  const world = WORLDS.find(({ levels }) => levels.some((level) => level.id === id));
  return world && { world, level: world.levels.find((level) => level.id === id) };
};
