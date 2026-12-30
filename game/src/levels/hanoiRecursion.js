import { hanoiCallStacks, hanoiSteps } from '../engine/steps';
import { shuffle } from '../engine/exam';
import {
  POLES, askMove, hanoiStage, newTower,
} from './hanoiStage';

const CODE = `
def hanoi(n, origem, aux, destino):
    if n == 1:
        mover(origem, destino)
        return
    hanoi(n-1, origem, destino, aux)
    hanoi(1, origem, aux, destino)
    hanoi(n-1, aux, origem, destino)
`;

const callText = ({ n, from, to }) => `hanoi(${n}): ${from} para ${to}`;

/** Os passos são sempre os de A para C. Aqui trocam-se os nomes para começar noutra haste. */
function plan({ discs, poles }) {
  const rename = ({ from, to, ...rest }) => ({
    ...rest, from: poles[POLES.indexOf(from)], to: poles[POLES.indexOf(to)],
  });
  return {
    steps: hanoiSteps(discs).map(rename),
    stacks: hanoiCallStacks(discs).map((stack) => stack.map(rename)),
  };
}

const setup = (ctx, { discs, poles }, calls) => hanoiStage(ctx, {
  discs, piles: newTower(discs, poles[0]), calls,
});

async function demo(ctx, input) {
  const stage = setup(ctx, input, true);
  const active = [];
  const show = () => stage.calls(active.map(callText));
  const [origin, spare, goal] = input.poles;
  ctx.lines(1);
  ctx.say(`Levar ${input.discs} discos de ${origin} para ${goal}. Cada chamada nova fica em cima da pilha.`);
  await ctx.beat(1800);

  const visit = async (n, from, via, to) => {
    active.push({ n, from, to });
    ctx.lines(2);
    await show();
    if (n === 1) {
      ctx.lines(2, 3, 4);
      ctx.say(`Caso base: o disco do topo vai de ${from} para ${to}, e a chamada acaba.`);
      await ctx.beat(500);
      await stage.carry(from, to);
      await ctx.beat(400);
    } else {
      ctx.lines(5);
      ctx.say(`hanoi(${n}) de ${from} para ${to}: primeiro tira ${n - 1 === 1 ? 'o disco' : `os ${n - 1} discos`} de cima para ${via}.`);
      await ctx.beat(1300);
      await visit(n - 1, from, to, via);
      ctx.lines(6);
      ctx.say(`De volta a hanoi(${n}): agora o disco ${n} pode ir para ${to}.`);
      await ctx.beat(1100);
      await visit(1, from, via, to);
      ctx.lines(7);
      ctx.say(`Falta trazer de ${via} para ${to} o que estava por cima do disco ${n}.`);
      await ctx.beat(1100);
      await visit(n - 1, via, from, to);
    }
    active.pop();
    await show();
  };
  await visit(input.discs, origin, spare, goal);
  ctx.lines();
  ctx.say('A pilha ficou vazia: todas as chamadas acabaram e a torre mudou de haste.');
}

async function play(ctx, input, { help }) {
  const { steps, stacks } = plan(input);
  const { discs, poles } = input;
  const stage = setup(ctx, input, help > 0);
  let focus = null;
  ctx.say('');
  for (let step = 0; step < steps.length;) {
    const { disc, from, to } = steps[step];
    const stack = stacks[step];
    // A última chamada fica escondida: é ela a resposta.
    const parent = stack[stack.length - 2];
    if (help > 1) {
      ctx.lines();
      await stage.calls(stack.slice(0, -1).map(callText));
    }
    const move = await askMove(ctx, stage, {
      pick: async (ids) => {
        const picked = await ctx.board.pick(ids);
        ctx.board.stopPicking();
        return picked;
      },
      question: (held) => ctx.ask(
        'Qual é o próximo movimento da recursão?',
        held
          ? `Para que haste vai o disco ${held}?`
          : `hanoi(${discs}) de ${poles[0]} para ${poles[2]}, movimento ${step + 1} de ${steps.length}.${help > 1 ? ' A pilha mostra o que está a ser resolvido.' : ''}`,
      ),
      focus,
    });
    if (move.from === from && move.to === to) {
      ctx.hit(`Certo: o disco ${disc} vai de ${from} para ${to}.`);
      ctx.lines(2, 3);
      if (help) await stage.calls(stack.map(callText));
      await stage.carry(from, to);
      focus = to;
      step += 1;
    } else {
      ctx.miss(`Não é o disco ${stage.top(move.from)} para ${move.to}. Neste momento a recursão está a resolver hanoi(${parent.n}) de ${parent.from} para ${parent.to}.`, 'chamadas');
      if (help === 1) await stage.calls(stack.slice(0, -1).map(callText));
      await stage.refuse(move.from);
      focus = move.from;
    }
  }
  if (help) await stage.calls([]);
  ctx.ask(`Os ${discs} discos estão na haste ${poles[2]}`, `Fizeste os ${steps.length} movimentos pela ordem da recursão.`);
}

export default {
  id: 'hanoi-recursao',
  title: 'Pensa como a recursão',
  summary: 'Prevê cada movimento de hanoi(n), com a pilha de chamadas à vista.',
  watch: 'Vê como cada chamada de hanoi fica à espera das que fez',
  lesson: 'Cada chamada só trata de um disco e confia o resto a chamadas mais pequenas. O caso base é um disco sozinho.',
  code: { title: 'hanoi em Python', text: CODE },
  guided: [
    { help: 2, make: () => ({ discs: 3, poles: POLES }) },
    { help: 1, make: () => ({ discs: 3, poles: ['B', 'A', 'C'] }) },
  ],
  solo: () => ({ discs: 4, poles: shuffle(POLES) }),
  demo,
  play,
};
