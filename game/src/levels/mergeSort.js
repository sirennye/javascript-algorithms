import { cell, codePanel } from '../ui/board';
import { h, moveSmoothly, shake } from '../ui/dom';
import { shuffle } from '../engine/exam';
import { mergeSteps } from '../engine/steps';

const CODE = `
def merge(L, R):
    S, i, j = [], 0, 0
    while i < len(L) and j < len(R):
        if L[i] <= R[j]:
            S.append(L[i]); i += 1
        else:
            S.append(R[j]); j += 1
    return S + L[i:] + R[j:]
`;

export default {
  id: 'merge-sort',
  title: 'As fusões do merge sort',
  summary: 'Junta as metades ordenadas, escolhendo sempre a cabeça que entra a seguir.',
  start(api, { again }) {
    const array = again ? shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 7) : [6, 2, 9, 4, 7, 1];
    const merges = mergeSteps(array);
    const total = merges.reduce((sum, { picks }) => sum + picks.length, 0);
    let current = 0;
    let done = 0;
    let taken = { left: 0, right: 0 };
    let output = [];

    const code = codePanel('merge em Python', CODE);
    const area = h('div', { class: 'merge' });
    const next = h('button', { type: 'button', class: 'main', hidden: true }, 'Próxima fusão');
    const history = h('p', { class: 'note' }, `Array inicial: [${array.join(', ')}]`);

    const draw = () => {
      const merge = merges[current];
      const side = (name, title) => h('div', { class: 'half' }, [
        h('p', {}, title),
        h('div', { class: 'array' }, merge[name].slice(taken[name]).map((value, index) => cell(value, {
          state: index ? 'waiting' : '',
          disabled: !next.hidden,
          label: `${value}, ${title}`,
          // eslint-disable-next-line no-use-before-define
          onclick: () => choose(name, index),
        }))),
      ]);
      area.replaceChildren(
        side('left', 'Metade esquerda, L'),
        side('right', 'Metade direita, R'),
        h('div', { class: 'half out-row' }, [
          h('p', {}, 'Resultado, S'),
          h('div', { class: 'array' }, output.map((value) => cell(value, { state: 'low', disabled: true }))),
        ]),
      );
    };

    const ask = () => {
      const { left, right } = merges[current];
      api.ask('Que elemento entra a seguir no resultado?', `Fusão ${current + 1} de ${merges.length}: [${left.join(', ')}] com [${right.join(', ')}]. Compara as duas cabeças.`);
    };

    function choose(side, index) {
      const {
        picks, left, right, result,
      } = merges[current];
      const headL = left[taken.left];
      const headR = right[taken.right];
      if (index || side !== picks[output.length]) {
        shake(area);
        api.miss(index
          ? 'O merge só olha para as cabeças, o primeiro elemento de cada metade.'
          : `A cabeça menor é ${Math.min(headL, headR)}, porque ${Math.min(headL, headR)} ≤ ${Math.max(headL, headR)}.`);
        return;
      }
      const value = side === 'left' ? headL : headR;
      done += 1;
      code.highlight(...(side === 'left' ? [4, 5] : [6, 7]));
      const finished = output.length + 1 === picks.length;
      moveSmoothly(area, () => {
        taken[side] += 1;
        output.push(value);
        if (finished) {
          output = [...result];
          taken = { left: left.length, right: right.length };
          next.hidden = current === merges.length - 1;
        }
        draw();
      });
      api.progress(done, total);
      if (!finished) {
        api.hit(`Certo: entra o ${value}.`);
        return;
      }
      code.highlight(8);
      api.hit(`Certo: entra o ${value}. Uma metade acabou, por isso o resto da outra é copiado sem comparar.`);
      history.textContent = `Última fusão: [${result.join(', ')}]`;
      if (current === merges.length - 1) {
        api.finish({ text: `[${array.join(', ')}] ficou [${result.join(', ')}]. São log n níveis de fusões, e cada nível custa O(n).` });
      } else {
        next.focus();
      }
    }

    next.addEventListener('click', () => {
      next.hidden = true;
      current += 1;
      taken = { left: 0, right: 0 };
      output = [];
      code.highlight();
      api.say('');
      ask();
      draw();
    });

    ask();
    api.board(area, h('div', { class: 'row' }, history, next));
    api.side(code.element);
    api.progress(0, total);
    draw();
  },
};
