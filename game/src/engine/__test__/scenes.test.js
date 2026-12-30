import bank from '../../data/perguntas-aed.json';
import { EXPLAIN } from '../../data/explicar';
import { WIDTH } from '../../anim/film';
import { SCENES, filmOf } from '../../anim/scenes';

const questions = [...bank.perguntas, ...Object.values(EXPLAIN).flat()];

describe('animações das perguntas', () => {
  it('há uma cena para cada pergunta, e nenhuma a mais', () => {
    expect(Object.keys(SCENES).sort()).toEqual(questions.map(({ id }) => id).sort());
  });

  it.each(questions.map((question) => [question.id, question]))('%s', (id, question) => {
    const {
      ask, solve, result, height,
    } = filmOf(id);
    expect(ask.length).toBeGreaterThan(1);
    expect(solve.length).toBeGreaterThan(1);

    // Quando a cena calcula a resposta, tem de dar o mesmo que o banco de perguntas.
    const minus = (value) => String(value).replace('−', '-');
    if (question.tipo === 'escolha') {
      if (typeof result === 'string') expect(question.opcoes[question.resposta]).toContain(result);
    } else {
      expect([result].flat().map(minus)).toEqual([question.resposta].flat().map(String));
    }

    [...ask, ...solve].forEach(({ caption, items }) => {
      expect(caption).not.toMatch(/undefined|NaN|null/);
      items.forEach((item, key) => {
        const where = `${key} em "${caption}"`;
        if (item.kind === 'link') {
          expect([where, items.has(item.from), items.has(item.to)]).toEqual([where, true, true]);
          return;
        }
        if (item.kind === 'curve') return;
        expect(`${item.text}${item.sub || ''}`).not.toMatch(/undefined|NaN|null/);
        const halfW = (item.w || item.r * 2 || 0) / 2;
        const halfH = (item.h || item.r * 2 || item.size * 0.8) / 2;
        const inside = item.x - halfW >= 0 && item.x + halfW <= WIDTH
          && item.y - halfH >= 0 && item.y + halfH + (item.sub ? 21 : 0) <= height + 1;
        expect([where, inside, [item.x, item.y]]).toEqual([where, true, [item.x, item.y]]);
      });
    });
  });
});
