import { hanoiSteps } from '../engine/steps';
import { askMove, hanoiStage, newTower } from './hanoiStage';

const POWERS = { 3: '³', 5: '⁵' };

/** Puzzle livre: levar a torre de A para C, com o menor número de movimentos. */
export default function hanoiPuzzle({ id, title, discs }) {
  const best = hanoiSteps(discs).length;

  async function play(ctx, start) {
    const stage = hanoiStage(ctx, { discs, piles: structuredClone(start) });
    const history = [];
    let focus = null;
    ctx.say('');
    const question = (held) => {
      const count = history.length === 1 ? '1 movimento' : `${history.length} movimentos`;
      ctx.ask('Leva a torre toda para a haste C.', held
        ? `Para que haste vai o disco ${held}? Toca na mesma para o pousar.`
        : `Toca numa haste para pegar no disco do topo. Um disco nunca fica em cima de um menor. ${count}, mínimo ${best}.`);
    };

    while (stage.piles.C.length < discs) {
      const move = await askMove(ctx, stage, {
        pick: (ids) => ctx.pickOr(ids, 'Desfazer', !history.length), question, focus,
      });
      if (!move) {
        const { from, to } = history.pop();
        ctx.say('');
        await stage.carry(to, from, 520);
        focus = null;
      } else {
        const { from, to } = move;
        const [disc, below] = [stage.top(from), stage.top(to)];
        focus = to;
        if (below < disc) {
          ctx.miss(`O disco ${disc} não pode ficar em cima do ${below}, que é menor.`, 'hanoi');
          await stage.refuse(from);
          focus = from;
        } else {
          ctx.say('');
          history.push(move);
          await stage.carry(from, to);
        }
      }
    }
    const extra = history.length - best;
    const least = `2${POWERS[discs]} − 1 = ${best}`;
    ctx.controls.replaceChildren();
    if (extra) {
      ctx.miss(`Fizeste ${history.length} movimentos e o mínimo é ${least}.`, 'hanoi');
      // Só o mínimo conta para o domínio, por isso um movimento a mais já passa do erro permitido.
      ctx.misses += extra;
    } else ctx.hit(`Fizeste ${history.length} movimentos, o mínimo: ${least}.`);
    ctx.ask('A torre está na haste C', extra ? 'Dá para fazer com menos movimentos.' : 'Não dá para fazer com menos.');
  }

  return {
    id,
    title,
    summary: `Leva a torre de A para C. O mínimo são ${best} movimentos.`,
    lesson: `Para mover ${discs} discos é preciso mover ${discs - 1}, depois o maior, e outra vez os ${discs - 1}.`,
    soloName: 'Resolver',
    goal: 'só vale com o mínimo de movimentos e, no máximo, 1 jogada proibida',
    guided: [],
    solo: () => newTower(discs),
    play,
  };
}
