import fs from 'fs';
import path from 'path';
import bank from '../../data/perguntas-aed.json';
import { CODE } from '../../data/codigo';
import { ERRORS, PUZZLE_ERRORS, errorOf } from '../../data/erros';
import { EXPLAIN } from '../../data/explicar';
import { SCENES } from '../../anim/scenes';

const ids = [...bank.perguntas, ...Object.values(EXPLAIN).flat()].map(({ id }) => id);

describe('tipos de erro', () => {
  it('cada pergunta pertence a um só tipo', () => {
    const listed = Object.values(ERRORS).flatMap(({ ask }) => ask);
    expect([...listed].sort()).toEqual([...ids].sort());
    ids.forEach((id) => expect(ERRORS[errorOf(id)]).toBeTruthy());
  });

  it('cada tipo tem animação e forma de tentar outra vez', () => {
    Object.values(ERRORS).forEach(({ film, ask, puzzle }) => {
      expect(SCENES[film]).toBeTruthy();
      expect(ask.length > 0 || Boolean(CODE[puzzle])).toBe(true);
    });
  });

  it('as linhas erradas e os erros dos níveis usam tipos que existem', () => {
    Object.entries(CODE).forEach(([level, variants]) => variants.forEach(({ wrong }) => {
      expect(PUZZLE_ERRORS[level]).toHaveLength(wrong.length);
      PUZZLE_ERRORS[level].forEach((kind) => expect(ERRORS[kind]).toBeTruthy());
    }));
    const folder = path.join(__dirname, '../../levels');
    const kinds = fs.readdirSync(folder).flatMap((file) => [...fs.readFileSync(path.join(folder, file), 'utf8').matchAll(/, '([a-z-]+)'\);/g)].map(([, kind]) => kind));
    expect(kinds.filter((kind) => ERRORS[kind]).length).toBeGreaterThanOrEqual(18);
  });
});
