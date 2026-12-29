import { getBoard } from '../scene/board';
import { codePanel } from './board';
import { h, replay } from './dom';
import { saveError } from './progress';
import { soundButton } from './sound';

/** Ecrã de jogo: pergunta, cena 3D, comentário, comandos e código. É o `ctx` que os níveis recebem. */
export function shell({ title, back, backText }) {
  const question = h('h1', { tabindex: -1 }, title);
  const help = h('p', { class: 'help' });
  const view = h('div', { class: 'view' });
  const feedback = h('p', { class: 'feedback', role: 'status' });
  const controls = h('div', { class: 'row controls' });
  const extra = h('div', { class: 'extra' });
  const side = h('div', { class: 'side' });
  const phases = h('div', { class: 'phases' });
  const errors = h('span', { class: 'errors' });
  const sound = soundButton();
  const calls = h('ol', { class: 'frames' });
  const stack = h('div', { class: 'stack' }, h('p', { class: 'note' }, 'Chamadas feitas até agora:'), calls);
  let code = null;
  let paused = false;
  let press = null;

  const ctx = {
    misses: 0,
    board: null,
    async open() {
      ctx.board = await getBoard();
      if (view.isConnected) ctx.board.mount(view);
      return view.isConnected;
    },
    reset() {
      ctx.misses = 0;
      errors.textContent = '';
      paused = false;
      press = null;
      view.hidden = false;
      controls.replaceChildren();
      extra.replaceChildren();
      ctx.say('');
      ctx.board.clear();
    },
    ask(text, more = '') {
      question.textContent = text;
      help.textContent = more;
    },
    say(text, kind = '') {
      feedback.textContent = text;
      feedback.className = `feedback ${kind}`;
      replay(feedback);
    },
    /** Mostra o botão do som nos níveis que o têm. */
    audible(yes) {
      sound.hidden = !yes;
    },
    hit(text) {
      if (ctx.board.sound) ctx.board.sound.hit();
      ctx.say(text, 'hit');
    },
    /** Conta um erro. Com `kind`, fica guardado nos erros mais comuns, com `example` ou o próprio texto. */
    miss(text, kind, example = text) {
      if (kind) saveError(kind, { text: example });
      ctx.misses += 1;
      errors.textContent = ctx.misses === 1 ? '1 erro' : `${ctx.misses} erros`;
      if (ctx.board.sound) ctx.board.sound.miss();
      ctx.say(text, 'miss');
    },
    /** Mostra o código ao lado da cena, ou esconde-o com null. */
    code(source) {
      code = source && codePanel(source.title, source.text);
      side.replaceChildren(...(code ? [code.element] : []));
    },
    /** Lista das chamadas recursivas já feitas, por baixo do código. */
    calls(texts) {
      calls.replaceChildren(...texts.map((text) => h('li', {}, text)));
      if (!stack.isConnected) side.append(stack);
    },
    lines: (...numbers) => code && code.highlight(...numbers),
    /** Batida da demonstração: espera, ou fica à espera de "Passo" quando está em pausa. */
    async beat(ms) {
      await ctx.board.wait(ms);
      if (paused) await new Promise((resolve) => { press = resolve; });
    },
    player() {
      const go = () => {
        const resume = press;
        press = null;
        if (resume) resume();
      };
      const pause = h('button', { type: 'button', class: 'plain' }, 'Pausar');
      const step = h('button', { type: 'button', class: 'plain', disabled: true }, 'Passo seguinte');
      const speed = h('button', { type: 'button', class: 'plain', 'aria-pressed': 'false' }, 'Mais rápido');
      pause.addEventListener('click', () => {
        paused = !paused;
        pause.textContent = paused ? 'Continuar' : 'Pausar';
        step.disabled = !paused;
        if (!paused) go();
      });
      step.addEventListener('click', go);
      speed.addEventListener('click', () => {
        const fast = ctx.board.speed === 1;
        ctx.board.speed = fast ? 2 : 1;
        speed.setAttribute('aria-pressed', String(fast));
      });
      controls.replaceChildren(pause, step, speed);
    },
    /** Botões no fim de uma fase. Resolve com o índice do escolhido. */
    choose(...names) {
      return new Promise((resolve) => {
        const buttons = names.map((name, index) => h('button', {
          type: 'button', class: index ? 'plain' : 'main', onclick: () => { controls.replaceChildren(); resolve(index); },
        }, name));
        controls.replaceChildren(...buttons);
        buttons[0].focus({ preventScroll: true });
      });
    },
    /** Respostas em botões, todas com o mesmo peso. Resolve com o texto da escolhida. */
    options(...names) {
      return new Promise((resolve) => {
        controls.replaceChildren(...names.map((name) => h('button', {
          type: 'button', class: 'plain', onclick: () => { controls.replaceChildren(); resolve(name); },
        }, name)));
      });
    },
    /** Espera por um toque na cena ou num botão extra. Resolve com o id, ou com null se foi o botão. */
    async pickOr(ids, text, disabled = false) {
      const picked = ctx.board.pick(ids);
      const answer = await new Promise((resolve) => {
        const button = h('button', { type: 'button', class: 'plain', onclick: () => resolve(null) }, text);
        button.disabled = disabled;
        // O botão que já lá está fica no mesmo sítio: só muda o que faz.
        controls.replaceChildren(button);
        picked.then(resolve);
      });
      ctx.board.stopPicking();
      return answer;
    },
    phases,
    view,
    extra,
    controls,
    focusTitle: () => question.focus({ preventScroll: true }),
  };

  const header = h(
    'header',
    { class: 'top' },
    h('a', { href: back }, backText),
    h('span', { class: 'level-title' }, title),
    errors,
    sound,
  );
  const main = h('main', { class: 'study' }, [
    phases,
    h('div', { class: 'ask' }, question, help),
    h('div', { class: 'play' }, h('div', { class: 'stage' }, view, feedback, controls, extra), side),
  ]);
  return { nodes: [header, main], ctx };
}
