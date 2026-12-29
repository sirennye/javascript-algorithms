import { h } from './dom';

/** Código Python dos slides, com as linhas do passo atual destacadas. */
export function codePanel(title, code) {
  const lines = code.trim().split('\n').map((text) => h('span', {}, `${text || ' '}\n`));
  const cursor = h('span', { class: 'cursor', style: 'opacity: 0' });
  const element = h('figure', { class: 'code' }, h('figcaption', {}, title), h('pre', { tabindex: 0 }, h('code', {}, cursor, lines)));
  return {
    element,
    highlight(...numbers) {
      lines.forEach((line, index) => line.classList.toggle('now', numbers.includes(index + 1)));
      const active = lines.filter((line, index) => numbers.includes(index + 1));
      cursor.style.opacity = active.length ? 1 : 0;
      if (!active.length) return;
      const last = active.at(-1);
      cursor.style.translate = `0 ${active[0].offsetTop}px`;
      cursor.style.height = `${last.offsetTop + last.offsetHeight - active[0].offsetTop}px`;
    },
  };
}

/** Bloco com um valor do array; a altura segue o valor, como nas cenas 3D. `update` muda-lhe o estado sem o refazer. */
export function cell(value, { index, most, onclick }) {
  const mark = h('span', { class: 'mark' });
  const button = h('button', {
    class: 'tile', type: 'button', onclick, 'aria-label': `${value}, posição ${index}`,
  }, String(value));
  const element = h('div', { class: 'cell', style: `--v:${value / most}` }, mark, button, h('span', { class: 'index' }, String(index)));
  return {
    element,
    update({ state, text, disabled }) {
      element.className = `cell ${state}`;
      mark.textContent = text;
      button.disabled = disabled;
    },
  };
}

const POLES = ['A', 'B', 'C'];

/** Três hastes de Hanói. poles = { A: [3, 2, 1], B: [], C: [] }, do fundo para o topo. */
export function hanoiBoard(discs, onPick) {
  const element = h('div', { class: 'hanoi', style: `--n:${discs}` });
  const render = (poles, held) => {
    // As hastes são refeitas a cada jogada: quem joga com o teclado fica na mesma haste.
    const focused = [...element.children].indexOf(document.activeElement);
    element.replaceChildren(...POLES.map((name) => h('button', {
      type: 'button',
      class: `pole ${held === name ? 'held' : ''}`,
      onclick: () => onPick(name),
      'aria-pressed': String(held === name),
      'aria-label': `Haste ${name}: ${poles[name].length ? `discos ${[...poles[name]].reverse().join(', ')} do topo para o fundo` : 'vazia'}`,
    }, [
      h('span', { class: 'discs' }, poles[name].map((disc) => h('span', {
        class: `disc ${disc % 2 ? 'odd' : 'even'}`, 'data-key': `d${disc}`, style: `--size:${disc / discs}`,
      }, String(disc)))),
      h('span', { class: 'pole-name' }, name),
    ])));
    if (focused >= 0) element.children[focused].focus({ preventScroll: true });
  };
  return { element, render };
}

export const newTower = (discs) => ({
  A: Array.from({ length: discs }, (_, i) => discs - i), B: [], C: [],
});
export const top = (pole) => pole[pole.length - 1];
