import { CODE } from '../../data/codigo';
import { fits, ordersOf } from '../code';

describe('montar o código', () => {
  Object.entries(CODE).forEach(([id, variants]) => variants.forEach((puzzle) => {
    it(`${id}: ${puzzle.title}`, () => {
      ordersOf(puzzle).forEach((order) => {
        expect([...order].sort()).toEqual([...puzzle.lines].sort());
        order.forEach((line, index) => expect(fits(puzzle, order.slice(0, index), line)).toBe(true));
      });
      // Uma linha errada nunca pode ser igual a uma certa, nem depois de tirar a indentação.
      puzzle.wrong.forEach(([line, why]) => {
        expect(why).toBeTruthy();
        expect(puzzle.lines.map((text) => text.trim())).not.toContain(line.trim());
      });
    });
  }));

  it('recusa uma linha certa fora da sua vez', () => {
    const [puzzle] = CODE.partition;
    expect(fits(puzzle, [], puzzle.lines[1])).toBe(true);
    expect(fits(puzzle, [], puzzle.lines[2])).toBe(false);
  });
});
