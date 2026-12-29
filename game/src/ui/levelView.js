import { badge, h, replay } from './dom';
import { savePracticed, status } from './progress';

/** Moldura dos níveis ainda sem cena 3D (mundo da Recursão): pergunta, tabuleiro e comentário. */
export function levelView({ world, level }, again = false) {
  const question = h('h1', { tabindex: -1 });
  const help = h('p', { class: 'help' });
  const feedback = h('p', { class: 'feedback', role: 'status' });
  const board = h('div', { class: 'board' });
  const side = h('div', { class: 'side' });
  const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Progresso no nível' });
  const errors = h('span', { class: 'errors' });
  const end = h('section', { class: 'end', hidden: true });
  let misses = 0;

  const main = h('main', { class: 'level' }, [
    h('div', { class: 'ask' }, question, help),
    h('div', { class: 'play' }, h('div', { class: 'stage' }, board, feedback, end), side),
  ]);

  const say = (text, kind = '') => {
    feedback.textContent = text;
    feedback.className = `feedback ${kind}`;
    replay(feedback);
  };

  const api = {
    ask(text, more) {
      question.textContent = text;
      help.textContent = more;
    },
    say,
    hit: (text) => say(text, 'hit'),
    miss(text) {
      misses += 1;
      errors.textContent = misses === 1 ? '1 erro' : `${misses} erros`;
      say(text, 'miss');
    },
    board: (...elements) => board.replaceChildren(...elements),
    side: (...elements) => side.replaceChildren(...elements),
    progress(done, total) {
      bar.max = total;
      bar.value = done;
      bar.hidden = false;
    },
    finish({ text }) {
      savePracticed(level.id);

      const following = world.levels[world.levels.indexOf(level) + 1];
      const nextLink = following
        ? h('a', { class: 'main', href: `#nivel-${following.id}` }, `Seguinte: ${following.title}`)
        : h('a', { class: 'main', href: `#exame-${world.id}` }, `Fazer o exame de ${world.name}`);
      const repeat = h('button', { type: 'button', class: 'plain' }, 'Repetir');
      repeat.addEventListener('click', () => {
        const fresh = levelView({ world, level }, true);
        document.querySelector('#app').replaceChildren(...fresh);
        fresh[1].querySelector('h1').focus();
      });
      question.textContent = 'Nível completo';
      help.textContent = '';
      end.replaceChildren(
        badge(status(level.id)),
        h('p', {}, misses ? `${text} Fizeste ${misses === 1 ? '1 erro' : `${misses} erros`}.` : `${text} Sem erros.`),
        h('div', { class: 'row' }, nextLink, repeat),
      );
      end.hidden = false;
      end.scrollIntoView({ block: 'nearest' });
      nextLink.focus({ preventScroll: true });
    },
  };

  const header = h('header', { class: 'top' }, [
    h('a', { href: `#mundo-${world.id}` }, `Voltar a ${world.name}`),
    h('span', { class: 'level-title' }, level.title),
    h('span', { class: 'meter' }, bar, errors),
  ]);
  bar.hidden = true;
  level.start(api, { again });
  return [header, main];
}
