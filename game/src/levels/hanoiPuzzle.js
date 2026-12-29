import { hanoiBoard, newTower, top } from '../ui/board';
import { h, moveSmoothly, shake } from '../ui/dom';
import { hanoiSteps } from '../engine/steps';

/** Puzzle livre: levar a torre de A para C. As estrelas dependem dos movimentos. */
export default function hanoiPuzzle({ id, title, discs }) {
  const best = hanoiSteps(discs).length;

  return {
    id,
    title,
    summary: `Leva a torre de A para C. O mínimo são ${best} movimentos.`,
    start(api) {
      let poles = newTower(discs);
      let held = null;
      let moves = 0;
      let history = [];

      const counter = h('p', { class: 'counter' });
      const undo = h('button', { type: 'button', class: 'plain' }, 'Desfazer');

      const board = hanoiBoard(discs, (name) => {
        if (held === null) {
          if (!poles[name].length) {
            api.say(`A haste ${name} está vazia. Escolhe uma haste com discos.`);
            return;
          }
          held = name;
          api.say(`Disco ${top(poles[name])} escolhido. Para que haste vai?`);
        } else if (held === name) {
          held = null;
          api.say('Disco pousado no mesmo sítio.');
        } else if (poles[name].length && top(poles[name]) < top(poles[held])) {
          api.say(`O disco ${top(poles[held])} não pode ficar em cima do ${top(poles[name])}, que é menor.`, 'miss');
          held = null;
          shake(board.element);
        } else {
          history.push(structuredClone(poles));
          poles[name].push(poles[held].pop());
          held = null;
          moves += 1;
          api.say('');
        }
        // eslint-disable-next-line no-use-before-define
        draw();
        if (poles.C.length === discs) {
          undo.disabled = true;
          let earned = 1;
          if (moves <= best * 1.5) earned = 2;
          if (moves === best) earned = 3;
          api.finish({
            stars: earned,
            text: moves === best
              ? `Fizeste ${moves} movimentos, o mínimo: 2${discs === 3 ? '³' : '⁵'} − 1.`
              : `Fizeste ${moves} movimentos. O mínimo é 2${discs === 3 ? '³' : '⁵'} − 1 = ${best}.`,
          });
        }
      });

      function draw() {
        moveSmoothly(board.element, () => board.render(poles, held));
        counter.textContent = `${moves} movimentos (mínimo ${best})`;
        undo.disabled = !history.length;
      }

      undo.addEventListener('click', () => {
        poles = history.pop();
        moves -= 1;
        held = null;
        draw();
      });

      api.ask('Leva a torre toda para a haste C.', 'Toca numa haste para pegar no disco do topo e noutra para o pousar. Um disco nunca fica em cima de um menor.');
      api.board(board.element, h('div', { class: 'row' }, counter, undo));
      history = [];
      draw();
    },
  };
}
