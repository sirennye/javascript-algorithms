import { cell, codePanel } from '../ui/board';
import { h, shake } from '../ui/dom';
import { binarySearchSteps } from '../engine/steps';

const CODE = `
def pesquisa(A, x, l, r):
    if l > r:
        return -1
    m = (l + r) // 2
    if A[m] == x:
        return m
    if A[m] < x:
        return pesquisa(A, x, m+1, r)
    return pesquisa(A, x, l, m-1)
`;

const SLIDES = [5, 7, 8, 10, 10, 12, 14, 17, 19, 20, 25, 29];

function randomRounds() {
  return [true, true, false].map((present) => {
    let value = Math.floor(Math.random() * 4) + 1;
    const array = Array.from({ length: 12 }, () => {
      value += Math.floor(Math.random() * 5) + 2;
      return value;
    });
    const pick = Math.floor(Math.random() * 12);
    return { array, target: present ? array[pick] : array[pick] + 1 };
  });
}

export default {
  id: 'pesquisa-binaria',
  title: 'Pesquisa binária',
  summary: 'Descobre que A[m] a recursão visita a seguir, até encontrar x ou ficar sem array.',
  start(api, { again }) {
    const rounds = again ? randomRounds() : [
      { array: SLIDES, target: 20 }, { array: SLIDES, target: 7 }, { array: SLIDES, target: 18 },
    ];
    // Em cada ronda: os meios visitados e a conclusão (encontrado ou não).
    const plans = rounds.map(({ array, target }) => binarySearchSteps(array, target));
    const total = plans.reduce((sum, { steps, found }) => sum + steps.length + (found < 0 ? 1 : 0), 0);
    let done = 0;
    let round = 0;
    let step = 0;

    const code = codePanel('Pesquisa binária recursiva', CODE);
    const array = h('div', { class: 'array' });
    const missing = h('button', { type: 'button', class: 'plain' }, 'x não está no array');
    const next = h('button', { type: 'button', class: 'main', hidden: true }, 'Próxima pesquisa');

    const calls = h('ol', { class: 'frames' });
    let cells = [];

    const lay = () => {
      const values = rounds[round].array;
      // eslint-disable-next-line no-use-before-define
      const pick = (index) => () => choose(index);
      const most = Math.max(...values);
      cells = values.map((value, index) => cell(value, { index, most, onclick: pick(index) }));
      array.replaceChildren(...cells.map(({ element }) => element));
    };

    const draw = () => {
      const { steps, end } = plans[round];
      const { l, r } = steps[step] || end;
      const last = step ? steps[step - 1].m : -1;
      cells.forEach(({ update }, index) => {
        const inside = index >= l && index <= r;
        let state = inside ? '' : 'out';
        if (index === last) state += ' seen';
        const text = [index === l && l <= r && 'l', index === r && l <= r && 'r'].filter(Boolean).join(' ');
        update({ state, text, disabled: !next.hidden });
      });
      // A última chamada é a que está ativa. A posição do meio não aparece: é ela a resposta.
      const { target, array: values } = rounds[round];
      const ended = step === steps.length && values[last] === target;
      calls.replaceChildren(...[...steps.slice(0, step), ...(ended ? [] : [{ l, r }])].map(
        ({ l: from, r: to }) => h('li', {}, `pesquisa(A, ${target}, ${from}, ${to})`),
      ));
      missing.disabled = !next.hidden;
    };

    const endRound = () => {
      if (round === rounds.length - 1) {
        missing.disabled = true;
        array.querySelectorAll('button').forEach((button) => { button.disabled = true; });
        api.finish({ text: 'A cada passo sobra metade do array: por isso são O(log n) passos.' });
      } else {
        next.hidden = false;
        draw();
        next.focus();
      }
    };

    const advance = (message, ...lines) => {
      done += 1;
      code.highlight(...lines);
      api.hit(message);
      api.progress(done, total);
    };

    function choose(index) {
      const { steps, found } = plans[round];
      const { target, array: values } = rounds[round];
      const current = steps[step];
      if (!current) {
        shake(array);
        api.miss('Já não há elementos entre l e r.');
        return;
      }
      if (index !== current.m) {
        shake(array.children[index]);
        api.miss(`O meio é m = (${current.l} + ${current.r}) // 2 = ${current.m}, e não ${index}.`);
        return;
      }
      step += 1;
      if (index === found) {
        advance(`A[${index}] = ${target}. Encontrado em ${steps.length} ${steps.length === 1 ? 'passo' : 'passos'}.`, 5, 6);
        draw();
        endRound();
        return;
      }
      const right = values[index] < target;
      advance(
        `A[${index}] = ${values[index]} é ${right ? 'menor' : 'maior'} do que ${target}: segue para a ${right ? 'direita' : 'esquerda'}.`,
        ...(right ? [7, 8] : [9]),
      );
      draw();
    }

    const ask = () => api.ask(
      `Procura x = ${rounds[round].target}. Que elemento é visitado a seguir?`,
      'Calcula m = (l + r) // 2 e toca em A[m]. Os números por baixo são os índices.',
    );

    missing.addEventListener('click', () => {
      if (plans[round].steps[step]) {
        shake(missing);
        api.miss('Ainda há elementos entre l e r, por isso a pesquisa continua.');
      } else {
        advance('Certo: l passou r, e a função devolve −1.', 2, 3);
        endRound();
      }
    });
    next.addEventListener('click', () => {
      next.hidden = true;
      round += 1;
      step = 0;
      code.highlight();
      api.say('');
      ask();
      lay();
      draw();
    });

    ask();
    api.board(array, h('div', { class: 'row' }, missing, next));
    api.side(code.element, h('div', { class: 'stack' }, h('p', { class: 'note' }, 'Chamadas feitas até agora:'), calls));
    api.progress(0, total);
    lay();
    draw();
  },
};
