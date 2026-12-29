import bank from '../data/perguntas-aed.json';
import { ERRORS } from '../data/erros';
import { EXPLAIN } from '../data/explicar';
import { CODE, codeId } from '../data/codigo';
import { shuffle } from '../engine/exam';
import { mixedSession, nextReview, reviewQueue } from '../engine/study';
import { STUDY_LEVELS } from '../worlds';
import { buildCode } from './codeView';
import { h } from './dom';
import { lastMistakes, mistakeText, openMistakes } from './mistakesView';
import {
  saveCard, saveFixed, saveSolo, status, study, today,
} from './progress';
import { askQuestion } from './question';
import { shell } from './shell';
import { isWin } from './studyView';

const questions = new Map([...bank.perguntas, ...Object.values(EXPLAIN).flat()].map((item) => [item.id, item]));
const codes = new Map(Object.entries(CODE).map(([level, variants]) => [codeId(level), variants]));

export const todayQueue = () => reviewQueue(study(), today(), {
  skills: STUDY_LEVELS.map(({ id }) => id), cards: [...questions.keys(), ...codes.keys()], errors: Object.keys(ERRORS),
});

const niceDay = (day) => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long' }).format(new Date(`${day}T12:00`));

/** Pergunta para tentar outra vez: de preferência uma que não seja a que se falhou. */
function retryOf(kind) {
  const { ask, puzzle } = ERRORS[kind];
  if (puzzle) return codeId(puzzle);
  const missed = study().errors[kind].last.map(({ id }) => id);
  const fresh = ask.filter((id) => !missed.includes(id));
  return shuffle(fresh.length ? fresh : ask)[0];
}

/** Escolhe já as perguntas de repetição, para nenhuma aparecer duas vezes na mesma revisão. */
function withRetries(queue) {
  const full = queue.map((item) => (item.kind === 'errors' ? { ...item, retry: retryOf(item.id) } : item));
  const retries = full.map(({ retry }) => retry);
  return full.filter(({ kind, id }) => kind !== 'cards' || !retries.includes(id));
}

const training = () => [h('a', { class: 'main', href: '#treino' }, 'Fazer um treino misturado'), h('a', { class: 'plain', href: '#' }, 'Voltar ao mapa')];

/** Uma fila de perguntas, código e algoritmos sem pistas, misturados. `end` diz o que mostrar no fim. */
function sessionView(title, queue, cardText, end) {
  const { nodes, ctx } = shell({ title, back: '#', backText: 'Voltar ao mapa' });

  const askCard = async (id, nextText, heading = cardText) => {
    ctx.view.hidden = true;
    if (codes.has(id)) {
      const won = await buildCode(ctx, codes.get(id), id.replace('codigo-', '')) <= 1;
      saveCard(id, won);
      await ctx.choose(nextText);
      return { right: won, sure: null };
    }
    ctx.ask(...heading);
    return askQuestion(ctx.extra, questions.get(id), nextText);
  };

  /** Primeiro o que se respondeu, depois a explicação, e por fim outra tentativa. */
  const explainError = async ({ id, retry }, nextText) => {
    ctx.view.hidden = true;
    ctx.ask(ERRORS[id].name, 'Olha para o que aconteceu. Consegues dizer onde está o erro antes de leres a explicação?');
    ctx.extra.replaceChildren(h('div', { class: 'mistake' }, lastMistakes(id, false)));
    await ctx.choose('Explica-me o erro');
    ctx.ask(ERRORS[id].name);
    ctx.extra.replaceChildren(h('div', { class: 'mistake' }, lastMistakes(id, true), ...mistakeText(id)));
    ctx.focusTitle();
    await ctx.choose('Tentar outra vez');
    ctx.say('');
    const { count: before } = study().errors[id];
    const answer = await askCard(retry, nextText, ['Agora sem o erro', 'Responde de memória, sem voltar à explicação.']);
    if (answer.right && answer.sure !== false && study().errors[id].count === before) saveFixed(id);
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
      if (kind === 'errors') {
        results.push(await explainError(queue[at], nextText));
      } else if (kind === 'cards') {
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
  const queue = withRetries(todayQueue());
  return sessionView('Revisão do dia', queue, ['Uma que ainda não está segura', 'Responde de memória, sem consultar.'], (results) => {
    const next = nextReview(study());
    return {
      text: queue.length ? `Revisão feita: ${count(results)} de ${queue.length} certas` : 'Hoje não há nada para rever',
      more: next ? `A próxima revisão é a ${niceDay(next)}.` : 'O que falhares nos níveis e nos exames volta aqui no dia seguinte.',
      links: training(),
    };
  });
}

/** Revisão dos erros mais comuns, cada um explicado e com outra tentativa. */
export function mistakesReview() {
  const queue = withRetries(openMistakes().slice(0, 3).map(({ kind }) => ({ kind: 'errors', id: kind })));
  return sessionView('Rever os teus erros', queue, [], (results) => ({
    text: queue.length ? `Erros revistos: acertaste ${count(results)} de ${queue.length}` : 'Não tens erros por corrigir',
    more: queue.length ? 'Para um erro ficar corrigido, tens de acertar com certeza noutro dia também. Ele volta na revisão.' : 'Os erros que fizeres aparecem aqui, explicados.',
    links: [h('a', { class: 'main', href: '#erros' }, 'Ver todos os teus erros'), h('a', { class: 'plain', href: '#' }, 'Voltar ao mapa')],
  }));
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
