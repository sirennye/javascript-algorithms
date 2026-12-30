import bank from '../../data/perguntas-aed.json';
import { LESSONS } from '../../data/aulas';
import { EXPLAIN } from '../../data/explicar';
import { SCENES } from '../../anim/scenes';
import { coverOf } from '../../anim/scenes/covers';

const byId = new Map([...bank.perguntas, ...Object.values(EXPLAIN).flat()].map((item) => [item.id, item]));

// Os temas de cada mundo, como em worlds.js, que não se importa aqui por trazer a cena 3D.
const THEMES = {
  1: ['complexidade', 'correção'],
  2: ['recursão'],
  3: ['ordenação'],
  4: ['listas'],
  5: ['pilhas e filas'],
  6: ['BST', 'AVL'],
  7: ['heaps'],
  8: ['dispersão', 'Java'],
  9: ['grafos', 'caminhos mais curtos'],
  10: ['matrizes esparsas', 'compressão'],
};

describe('explicações', () => {
  Object.entries(THEMES).forEach(([id, themes]) => it(themes.join(', '), () => {
    const { parts, check, traps } = LESSONS[id];
    const films = parts.map(({ film }) => film).filter(Boolean);
    films.forEach((film) => {
      expect(SCENES[film]).toBeTruthy();
      expect(themes).toContain(byId.get(film).tema);
    });
    parts.filter(({ cover }) => cover).forEach(({ cover }) => expect(coverOf(cover).solve.length).toBeGreaterThan(0));
    // As perguntas do fim são do tema e não apareceram já resolvidas na explicação.
    check.forEach((question) => {
      expect(themes).toContain(byId.get(question).tema);
      expect(films).not.toContain(question);
    });
    expect(traps.length).toBeGreaterThan(0);
    parts.forEach(({ table = [[]] }) => table.forEach((row) => expect(row).toHaveLength(table[0].length)));
  }));
});
