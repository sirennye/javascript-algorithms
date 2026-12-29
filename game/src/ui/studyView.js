import { CODE, codeId } from '../data/codigo';
import { EXPLAIN } from '../data/explicar';
import { shuffle } from '../engine/exam';
import { daysWon } from '../engine/study';
import { buildCode } from './codeView';
import { badge, h } from './dom';
import {
  saveCard, savePracticed, saveSeen, saveSolo, status, study,
} from './progress';
import { askQuestion } from './question';
import { shell } from './shell';

const NAMES = {
  ver: 'Ver', prever: 'Prever', solo: 'Sem pistas', codigo: 'Montar código', explicar: 'Explicar',
};
const START = {
  novo: 'ver', visto: 'prever', praticado: 'solo', dominado: 'solo',
};

export const isWin = (level, misses) => misses <= (level.allowed ?? 1);

function progressText(level, won) {
  const { id } = level;
  if (!won) return `Ainda não contou para o domínio: ${level.goal || (level.allowed === 0 ? 'só vale acertar em tudo' : 'só vale acabar com 1 erro ou menos')}. Volta na revisão de amanhã.`;
  if (status(id) === 'dominado') return 'Acertaste sem pistas em dois dias diferentes. Este tema está dominado, e a revisão vai espaçar-se.';
  return `Já tens ${daysWon(study(), id)} de 2 dias sem pistas. Amanhã aparece na revisão, para veres se ficou.`;
}

/** Nível com as fases de estudo: ver, prever, fazer sem pistas, montar o código e explicar. */
export function studyView({ world, level }) {
  const { nodes, ctx } = shell({
    title: level.title, back: `#mundo-${world.id}`, backText: `Voltar a ${world.name}`,
  });
  const code = CODE[level.id];
  const names = [...(level.demo ? ['ver', 'prever'] : []), 'solo', ...(code ? ['codigo'] : []), 'explicar'];
  const label = (name) => (name === 'solo' && level.soloName) || NAMES[name];
  ctx.audible(level.sound);
  let last = null;
  let won = null;

  const steps = {
    async ver() {
      ctx.code(level.code);
      ctx.ask(level.watch, 'Vê uma vez até ao fim. Podes pausar e avançar passo a passo.');
      ctx.player();
      await level.demo(ctx, (level.watchInput || level.guided[0].make)());
      saveSeen(level.id);
      return (await ctx.choose('Agora prevejo eu', 'Ver outra vez')) ? 'ver' : 'prever';
    },
    async prever() {
      for (let round = 0; round < level.guided.length; round += 1) {
        const { make, help } = level.guided[round];
        if (round) ctx.reset();
        ctx.code(level.code);
        await level.play(ctx, make(), { help });
        const more = round < level.guided.length - 1;
        await ctx.choose(more ? 'Outro, com menos pistas' : 'Fazer sem pistas');
      }
      savePracticed(level.id);
      return 'solo';
    },
    async solo() {
      ctx.code(null);
      last = level.solo();
      await level.play(ctx, last, { help: 0 });
      won = isWin(level, ctx.misses);
      saveSolo(level.id, won);
      await ctx.choose(code ? 'Montar o código' : 'Explicar porquê');
      return code ? 'codigo' : 'explicar';
    },
    async codigo() {
      ctx.code(null);
      saveCard(codeId(level.id), await buildCode(ctx, code) <= 1);
      await ctx.choose('Explicar porquê');
      return 'explicar';
    },
    async explicar() {
      ctx.code(null);
      ctx.view.hidden = true;
      ctx.ask('Explica porquê', 'No teste também tens de justificar.');
      const [question] = shuffle(EXPLAIN[level.id]);
      const { right, sure } = await askQuestion(ctx.extra, question, 'Acabar o nível', { explain: true });
      saveCard(question.id, right, sure);
      return 'fim';
    },
    async fim() {
      const following = world.levels[world.levels.indexOf(level) + 1];
      const next = following
        ? h('a', { class: 'main', href: `#nivel-${following.id}` }, `Seguinte: ${following.title}`)
        : h('a', { class: 'main', href: `#exame-${world.id}` }, `Fazer o exame de ${world.name}`);
      ctx.code(null);
      ctx.ask(won === null ? 'Falta fazeres uma vez sem pistas' : 'Nível completo', level.lesson);
      ctx.extra.replaceChildren(h('section', { class: 'end' }, [
        badge(status(level.id)),
        h('p', {}, won === null ? 'O domínio conta as vezes em que resolves sem pistas.' : progressText(level, won)),
        // eslint-disable-next-line no-use-before-define
        h('div', { class: 'row' }, next, h('button', { type: 'button', class: 'plain', onclick: () => run('solo') }, 'Repetir sem pistas')),
      ]));
      next.focus({ preventScroll: true });
      if (!last || !level.demo) {
        ctx.view.hidden = true;
        return null;
      }
      ctx.board.speed = 2;
      await level.demo(ctx, last);
      ctx.say('Esta foi a tua solução, do princípio ao fim.');
      return null;
    },
  };

  let current = 0;
  async function run(first) {
    current += 1;
    const mine = current;
    let name = first;
    while (name && mine === current) {
      ctx.reset();
      const now = name;
      ctx.phases.replaceChildren(h('ol', { 'aria-label': 'Fases do nível' }, names.map((item) => h('li', {}, h('button', {
        type: 'button', 'aria-current': item === now ? 'step' : null, onclick: () => run(item),
      }, label(item))))));
      ctx.focusTitle();
      name = await steps[now]();
    }
  }

  ctx.open().then((ready) => {
    if (ready) run(level.demo ? START[status(level.id)] : 'solo');
  });
  return nodes;
}
