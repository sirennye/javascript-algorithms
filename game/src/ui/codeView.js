import { PUZZLE_ERRORS } from '../data/erros';
import { fits } from '../engine/code';
import { shuffle } from '../engine/exam';
import { h } from './dom';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** A linha voa do monte para o seu lugar no programa. */
function fly(element, from) {
  if (calm.matches) return;
  const to = element.getBoundingClientRect();
  element.animate([
    {
      translate: `${from.left - to.left}px ${from.top - to.top}px`, scale: 1.04, background: '#ffd35c', color: '#04261b',
    },
    {
      translate: '0 0', scale: 1, background: '#ffd35c', color: '#04261b', offset: 0.7,
    },
    { translate: '0 0', scale: 1 },
  ], { duration: 520, easing: 'cubic-bezier(.2, .9, .25, 1)' });
}

/** Montar o código, linha a linha. Resolve com o número de erros quando o programa está completo. */
export function buildCode(ctx, variants, level) {
  const [puzzle] = shuffle(variants);
  const placed = [];
  let misses = 0;
  ctx.view.hidden = true;
  ctx.ask('Que linha vem a seguir?', 'Toca nas linhas pela ordem do programa. Duas estão a mais, cada uma com um erro típico. A indentação aparece quando a linha pousa.');

  return new Promise((resolve) => {
    const slots = puzzle.lines.map(() => h('span', { class: 'slot' }, '\n'));
    const given = puzzle.given.map((text) => h('span', {}, `${text}\n`));
    const program = h('figure', { class: 'code' }, h('figcaption', {}, puzzle.title), h('pre', { tabindex: 0 }, h('code', {}, given, slots)));
    const pool = h('div', { class: 'pool', role: 'group', 'aria-label': 'Linhas por colocar' });

    const pick = (button, line, why) => {
      if (!fits(puzzle, placed, line)) {
        misses += 1;
        const kind = why && PUZZLE_ERRORS[level][puzzle.wrong.findIndex(([text]) => text === line)];
        ctx.miss(why || 'Essa linha faz parte do programa, mas não vem agora.', kind, `Puseste a linha ${line.trim()} em ${puzzle.title}. ${why}`);
        // Uma linha com erro já ensinou o que tinha a ensinar.
        if (why) button.disabled = true;
        return;
      }
      const from = button.getBoundingClientRect();
      const slot = slots[placed.length];
      placed.push(line);
      slot.textContent = `${line}\n`;
      slot.className = 'set';
      button.remove();
      fly(slot, from);
      if (placed.length < slots.length) {
        ctx.say(`Certo. Faltam ${slots.length - placed.length}.`.replace('Faltam 1.', 'Falta 1.'), 'hit');
        const next = pool.querySelector('button:enabled');
        if (next) next.focus({ preventScroll: true });
        return;
      }
      pool.remove();
      ctx.ask('O programa está completo', 'Lê-o do princípio ao fim e pensa no que faz cada linha.');
      if (misses) ctx.say(`Montaste o código com ${misses === 1 ? '1 erro' : `${misses} erros`}.`);
      else ctx.hit('Montaste o código sem erros.');
      resolve(misses);
    };

    pool.append(...shuffle([...puzzle.lines.map((line) => [line]), ...puzzle.wrong]).map(([line, why]) => {
      const button = h('button', { type: 'button' }, line.trim());
      button.addEventListener('click', () => pick(button, line, why));
      return button;
    }));
    ctx.extra.replaceChildren(h('div', { class: 'builder' }, program, pool));
  });
}
