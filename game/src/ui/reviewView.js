import bank from '../data/perguntas-aed.json';
import { EXPLAIN } from '../data/explicar';
import { CODE, codeId } from '../data/codigo';
import { mixedSession, nextReview, reviewQueue } from '../engine/study';
import { STUDY_LEVELS } from '../worlds';
import { buildCode } from './codeView';
import { h } from './dom';
import {
  saveCard, saveSolo, status, study, today,
} from './progress';
import { askQuestion } from './question';
import { shell } from './shell';
import { isWin } from './studyView';

const questions = new Map([...bank.perguntas, ...Object.values(EXPLAIN).flat()].map((item) => [item.id, item]));
const codes = new Map(Object.entries(CODE).map(([level, variants]) => [codeId(level), variants]));

export const todayQueue = () => reviewQueue(study(), today(), {
  skills: STUDY_LEVELS.map(({ id }) => id), cards: [...questions.keys(), ...codes.keys()],
});

const niceDay = (day) => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00`));

const training = () => [h('a', { class: 'main', href: '#treino' }, 'Fazer um treino misturado'), h('a', { class: 'plain', href: '#' }, 'Voltar ao mapa')];

/** Uma fila de perguntas, código e algoritmos sem pistas, misturados. `end` diz o que mostrar no fim. */
function sessionView(title, queue, cardText, end) {
  const { nodes, ctx } = shell({ title, back: '#', backText: 'Voltar ao mapa' });

  const askCard = async (id, nextText) => {
    ctx.view.hidden = true;
    if (codes.has(id)) {
      const won = await buildCode(ctx, codes.get(id)) <= 1;
      saveCard(id, won);
      await ctx.choose(nextText);
      return { right: won, sure: null };
    }
    ctx.ask(...cardText);
    const answer = await askQuestion(ctx.extra, questions.get(id), nextText);
    saveCard(id, answer.right, answer.sure);
    return answer;
  };

  ctx.open().then(async (ready) => {
    if (!ready) return;
    const results = [];
    for (let at = 0; at < queue.length; at += 1) {
      const { kind, id } = queue[at];
      const nextText = at < queue.length - 1 ? 'Seguinte' : 'Acabar';
      ctx.reset();
      ctx.code(null);
      ctx.audible(false);
      ctx.phases.replaceChildren(h('p', { class: 'note' }, `${at + 1} de ${queue.length}`));
      if (kind === 'cards') {
        results.push(await askCard(id, nextText));
      } else {
        const level = STUDY_LEVELS.find((item) => item.id === id);
        ctx.audible(level.sound);
        await level.play(ctx, level.solo(), { help: 0 });
        const right = isWin(level, ctx.misses);
        saveSolo(id, right);
        results.push({ right, sure: null });
        await ctx.choose(nextText);
      }
    }
    const { text, more, links } = end(results);
    ctx.reset();
    ctx.code(null);
    ctx.audible(false);
    ctx.phases.replaceChildren();
    ctx.view.hidden = true;
    ctx.ask(text, more);
    ctx.extra.replaceChildren(h('div', { class: 'row' }, links));
    ctx.focusTitle();
  });
  return nodes;
}

const count = (results) => results.filter(({ right }) => right).length;

/** Revisão do dia: o que falhaste ou acertaste com dúvidas, e algoritmos sem pistas. */
export function reviewView() {
  const queue = todayQueue();
  return sessionView('Revisão do dia', queue, ['Uma que ainda não está segura', 'Responde de memória, sem consultar.'], (results) => {
    const next = nextReview(study());
    return {
      text: queue.length ? `Revisão feita: ${count(results)} de ${queue.length} certas` : 'Hoje não há nada para rever',
      more: next ? `A próxima revisão é a ${niceDay(next)}.` : 'O que falhares nos níveis e nos exames volta aqui no dia seguinte.',
      links: training(),
    };
  });
}

/** Treino misturado: temas baralhados, sem dizer de que tema é cada pergunta. */
export function mixedView() {
  const practiced = STUDY_LEVELS.map(({ id }) => id).filter((id) => ['praticado', 'dominado'].includes(status(id)));
  const queue = mixedSession([...questions.values()], practiced);
  return sessionView('Treino misturado', queue, ['De que tema é esta?', 'No teste ninguém te diz que matéria usar. Descobre primeiro o tema e responde de memória.'], (results) => {
    const sure = results.filter((item) => item.sure);
    let more = 'Desta vez não tiveste a certeza em nenhuma pergunta. As que falhaste ou acertaste com dúvidas voltam na revisão.';
    if (sure.length) more = `Tiveste a certeza em ${sure.length} e acertaste ${count(sure)} dessas. As que falhaste ou acertaste com dúvidas voltam na revisão.`;
    return { text: `Treino feito: ${count(results)} de ${queue.length} certas`, more, links: training() };
  });
}
