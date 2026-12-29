import { cell, codePanel } from '../ui/board';
import { h, moveSmoothly, shake } from '../ui/dom';
import { shuffle } from '../engine/exam';
import { partitionSteps } from '../engine/steps';

const CODE = `
def partition(S, l, r):
    x = S[r]
    i = l - 1
    for j in range(l, r):
        if S[j] <= x:
            i = i + 1
            S[i], S[j] = S[j], S[i]
    S[i+1], S[r] = S[r], S[i+1]
    return i + 1
`;

function randomArray(size) {
  const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, size);
  const sorted = [...values].sort((a, b) => a - b);
  // O pivô fica perto do meio, para haver elementos dos dois lados.
  const pivot = sorted[Math.floor(size / 2)];
  return [...values.filter((value) => value !== pivot), pivot];
}

export default {
  id: 'partition',
  title: 'O partition do quicksort',
  summary: 'Faz as trocas do partition, com o pivô à direita, como nos slides.',
  start(api, { again }) {
    const rounds = again ? [randomArray(7), randomArray(8)] : [[7, 2, 9, 4, 3, 8, 5], [3, 8, 1, 6, 9, 2, 7, 5]];
    const plans = rounds.map(partitionSteps);
    const total = plans.reduce((sum, { moves }) => sum + moves.length, 0);
    let round = 0;
    let step = 0;
    let done = 0;
    let array = [...rounds[0]];
    let lifted = null;

    const code = codePanel('partition em Python', CODE);
    const tiles = h('div', { class: 'array' });
    const zones = h('p', { class: 'zones' });
    const next = h('button', { type: 'button', class: 'main', hidden: true }, 'Próximo array');

    const draw = () => {
      const { pivot, moves } = plans[round];
      const over = step === moves.length;
      const scanned = step ? moves[step - 1].from : -1;
      const pivotAt = array.indexOf(pivot);
      tiles.replaceChildren(...array.map((value, index) => {
        let state = '';
        if (index < step && !over) state = 'low';
        else if (index <= scanned && !over) state = 'high';
        if (over) state = index < pivotAt ? 'low' : 'high';
        if (value === pivot) state = 'pivot';
        if (index === lifted) state += ' lifted';
        const marks = [value === pivot && 'pivô', !over && step > 0 && index === step - 1 && 'i'].filter(Boolean);
        return cell(value, {
          index,
          state,
          mark: marks.join(' '),
          disabled: over,
          // eslint-disable-next-line no-use-before-define
          onclick: () => choose(index),
        });
      }));
      zones.replaceChildren(
        h('span', { class: 'low' }, `já visto, ≤ ${pivot}`),
        h('span', { class: 'high' }, `já visto, > ${pivot}`),
      );
    };

    const ask = () => {
      const { pivot } = plans[round];
      if (lifted === null) {
        api.ask('Que elemento muda de lugar a seguir?', `O j percorre o array da esquerda para a direita, à procura de valores ≤ ${pivot}. No fim, move-se o pivô.`);
      } else {
        api.ask(`Com que posição troca o ${array[lifted]}?`, 'Toca no destino. Se o elemento já está no sítio certo, toca nele outra vez.');
      }
    };

    function choose(index) {
      const { pivot, moves } = plans[round];
      const { from, to } = moves[step];
      const isPivotMove = from === array.length - 1;

      if (lifted === null) {
        if (index !== from) {
          shake(tiles.children[index]);
          if (index < step) api.miss(`O ${array[index]} já está na zona dos ≤ ${pivot}.`);
          else if (array[index] > pivot) api.miss(`${array[index]} > ${pivot}, por isso o j passa à frente sem trocar.`);
          else if (index === array.length - 1) api.miss('O pivô só se move no fim. Ainda há elementos ≤ pivô por ver.');
          else api.miss(`${array[index]} ≤ ${pivot}, mas há outro mais à esquerda que o j encontra primeiro.`);
          return;
        }
        lifted = index;
        code.highlight(...(isPivotMove ? [8] : [5]));
        api.say(isPivotMove ? 'Certo: o j chegou ao fim, falta o pivô.' : `Certo: ${array[index]} ≤ ${pivot}.`, 'hit');
        draw();
        ask();
        tiles.children[index].querySelector('button').focus();
        return;
      }

      if (index !== to) {
        shake(tiles.children[index]);
        api.miss(isPivotMove
          ? `O pivô troca com S[i+1], a primeira posição da zona dos > ${pivot}.`
          : `O i avança uma posição e a troca é com S[i], logo a seguir à zona dos ≤ ${pivot}.`);
        return;
      }

      moveSmoothly(tiles, () => {
        [array[from], array[to]] = [array[to], array[from]];
        lifted = null;
        step += 1;
        draw();
      });
      done += 1;
      code.highlight(...(isPivotMove ? [8, 9] : [6, 7]));
      api.hit(from === to ? `Certo: troca consigo próprio e fica na posição ${to}.` : `Certo: S[${from}] e S[${to}] trocam.`);
      api.progress(done, total);

      if (step < moves.length) {
        ask();
      } else if (round < rounds.length - 1) {
        api.ask(`O pivô ${pivot} ficou na posição ${to}, que já é a final.`, `Resultado: [${array.join(', ')}]. À esquerda está o que é ≤ ${pivot}, à direita o que é maior.`);
        next.hidden = false;
        next.focus();
      } else {
        api.finish({ text: `Resultado: [${array.join(', ')}]. O quicksort repete isto dos dois lados do ${pivot}.` });
      }
    }

    next.addEventListener('click', () => {
      next.hidden = true;
      round += 1;
      step = 0;
      array = [...rounds[round]];
      code.highlight();
      api.say('');
      ask();
      draw();
    });

    ask();
    api.board(tiles, h('div', { class: 'row' }, zones, next));
    api.side(code.element);
    api.progress(0, total);
    draw();
  },
};
