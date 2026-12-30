import bank from '../data/perguntas-aed.json';
import { clock, DAILY_SECONDS, dailyQuestion } from '../engine/habit';
import { h } from './dom';
import { saveDaily, study, today } from './progress';
import { askQuestion } from './question';
import { shell } from './shell';

/** Só perguntas curtas, para se lerem de uma vez no cartão da página inicial. */
const SHORT = bank.perguntas.filter(({ enunciado }) => enunciado.length <= 130);

export const questionOfDay = () => dailyQuestion(SHORT, today());
export const dailyResult = () => (study().daily || {})[today()];

/** O desafio do dia: uma pergunta e três minutos. O tempo só decide a conquista, não corta a resposta. */
export function dailyView() {
  const { nodes, ctx } = shell({ title: 'Desafio do dia', back: '#', backText: 'Voltar ao início' });
  const day = today();
  const before = dailyResult();

  ctx.open().then(async (ready) => {
    if (!ready) return;
    ctx.reset();
    ctx.audible(false);
    ctx.view.hidden = true;
    const left = h('span', { class: 'mono countdown', role: 'timer' }, clock(DAILY_SECONDS));
    const label = h('p', { class: 'note' }, 'Tempo: ', left);
    ctx.phases.replaceChildren(before ? h('p', { class: 'note' }, 'Hoje já respondeste. Agora é só para treinar.') : label);
    ctx.ask('Desafio do dia', 'Uma pergunta por dia. Se o tempo acabar, podes responder na mesma.');
    const start = performance.now();
    const passed = () => Math.round((performance.now() - start) / 1000);
    const timer = setInterval(() => {
      if (!label.isConnected) {
        clearInterval(timer);
        return;
      }
      left.textContent = clock(Math.max(0, DAILY_SECONDS - passed()));
      left.classList.toggle('late', passed() > DAILY_SECONDS);
    }, 500);
    const { right } = await askQuestion(ctx.extra, questionOfDay(), 'Acabar', {
      onAnswer: (result) => {
        clearInterval(timer);
        if (!before) saveDaily(day, result.right, passed());
      },
    });
    const { seconds } = (study().daily || {})[day];
    ctx.phases.replaceChildren();
    ctx.ask(
      right ? 'Desafio resolvido' : 'Hoje não foi, amanhã há outro',
      right ? `A tua primeira resposta de hoje demorou ${clock(seconds)}.` : 'A pergunta fica guardada e volta na tua revisão.',
    );
    ctx.extra.replaceChildren(h('div', { class: 'row' }, h('a', { class: 'main', href: '#' }, 'Voltar ao início'), h('a', { class: 'plain', href: '#treino' }, 'Fazer um treino misturado')));
    ctx.focusTitle();
  });
  return nodes;
}
