import bank from '../data/perguntas-aed.json';
import { EXPLAIN } from '../data/explicar';
import { nextReview, reviewQueue } from '../engine/study';
import { STUDY_LEVELS } from '../worlds';
import { h } from './dom';
import {
  saveCard, saveSolo, study, today,
} from './progress';
import { askQuestion } from './question';
import { shell } from './shell';
import { isWin } from './studyView';

const questions = new Map([...bank.perguntas, ...Object.values(EXPLAIN).flat()].map((item) => [item.id, item]));

export const todayQueue = () => reviewQueue(study(), today(), {
  skills: STUDY_LEVELS.map(({ id }) => id), cards: [...questions.keys()],
});

const niceDay = (day) => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00`));

/** Revisão do dia: perguntas falhadas e algoritmos sem pistas, misturados. */
export function reviewView() {
  const { nodes, ctx } = shell({ title: 'Revisão do dia', back: '#', backText: 'Voltar ao mapa' });
  const queue = todayQueue();

  const end = (right) => {
    const next = nextReview(study());
    ctx.reset();
    ctx.code(null);
    ctx.view.hidden = true;
    ctx.ask(
      queue.length ? `Revisão feita: ${right} de ${queue.length} certas` : 'Hoje não há nada para rever',
      next ? `A próxima revisão é a ${niceDay(next)}.` : 'O que falhares nos níveis e nos exames volta aqui no dia seguinte.',
    );
    ctx.extra.replaceChildren(h('div', { class: 'row' }, h('a', { class: 'main', href: '#mundo-3' }, 'Treinar Ordenação'), h('a', { class: 'plain', href: '#' }, 'Voltar ao mapa')));
    ctx.focusTitle();
  };

  ctx.open().then(async (ready) => {
    if (!ready) return;
    let right = 0;
    for (let at = 0; at < queue.length; at += 1) {
      const { kind, id } = queue[at];
      const nextText = at < queue.length - 1 ? 'Seguinte' : 'Acabar a revisão';
      let won;
      ctx.reset();
      ctx.code(null);
      ctx.audible(false);
      ctx.phases.replaceChildren(h('p', { class: 'note' }, `${at + 1} de ${queue.length}`));
      if (kind === 'cards') {
        ctx.view.hidden = true;
        ctx.ask('Uma que já falhaste', 'Responde de memória, sem consultar.');
        won = await askQuestion(ctx.extra, questions.get(id), nextText);
        saveCard(id, won);
      } else {
        const level = STUDY_LEVELS.find((item) => item.id === id);
        ctx.audible(level.sound);
        await level.play(ctx, level.solo(), { help: 0 });
        won = isWin(level, ctx.misses);
        saveSolo(id, won);
        await ctx.choose(nextText);
      }
      if (won) right += 1;
    }
    end(right);
  });
  return nodes;
}
