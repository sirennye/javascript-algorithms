import {
  codePanel, hanoiBoard, newTower, top,
} from '../ui/board';
import { h, moveSmoothly, shake } from '../ui/dom';
import { hanoiCallStacks, hanoiSteps } from '../engine/steps';

const DISCS = 4;
const CODE = `
def hanoi(n, origem, aux, destino):
    if n == 1:
        mover(origem, destino)
        return
    hanoi(n-1, origem, destino, aux)
    hanoi(1, origem, aux, destino)
    hanoi(n-1, aux, origem, destino)
`;

export default {
  id: 'hanoi-recursao',
  title: 'Pensa como a recursão',
  summary: 'Prevê cada movimento de hanoi(4, A, B, C), com a pilha de chamadas à vista.',
  start(api) {
    const steps = hanoiSteps(DISCS);
    const stacks = hanoiCallStacks(DISCS);
    const poles = newTower(DISCS);
    let step = 0;
    let held = null;

    const code = codePanel('hanoi em Python', CODE);
    const frames = h('ol', { class: 'frames' });
    const caption = h('p', { class: 'note' });
    const showStack = (index, text, hidden = 0) => {
      caption.textContent = text;
      frames.replaceChildren(...stacks[index].slice(0, DISCS - hidden).map(({ n, from, to }) => h('li', {}, `hanoi(${n}): ${from} para ${to}`)));
    };

    const board = hanoiBoard(DISCS, (name) => {
      if (held === null) {
        if (!poles[name].length) return;
        held = name;
        board.render(poles, held);
        return;
      }
      if (held === name) {
        held = null;
        board.render(poles, held);
        return;
      }
      const { disc, from, to } = steps[step];
      if (held === from && name === to) {
        moveSmoothly(board.element, () => {
          poles[to].push(poles[from].pop());
          held = null;
          board.render(poles, held);
        });
        api.hit(`Certo: o disco ${disc} vai de ${from} para ${to}.`);
        showStack(step, 'Chamadas ativas na última jogada:');
        code.highlight(2, 3);
        step += 1;
        api.progress(step, steps.length);
        if (step === steps.length) api.finish({ text: `Fizeste os ${steps.length} movimentos pela ordem da recursão.` });
      } else {
        const wrong = top(poles[held]);
        const parent = stacks[step][stacks[step].length - 2];
        held = null;
        board.render(poles, held);
        shake(board.element);
        api.miss(`Não é o disco ${wrong} para ${name}. Neste momento a recursão está a resolver hanoi(${parent.n}) de ${parent.from} para ${parent.to}.`);
        // O caso base fica escondido: é ele a resposta.
        const depth = stacks[step].length - 1;
        showStack(step, 'Chamadas ativas agora:', DISCS - depth);
      }
    });

    api.ask('Qual é o próximo movimento da recursão?', 'Toca na haste de origem e depois na de destino. Para mover n discos, a recursão move primeiro n − 1 para a haste auxiliar.');
    caption.textContent = 'As chamadas ativas aparecem depois da primeira jogada.';
    api.board(board.element);
    api.side(code.element, h('div', { class: 'stack' }, caption, frames));
    board.render(poles, held);
    api.progress(0, steps.length);
  },
};
