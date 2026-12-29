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

/** Azulejo com um valor do array. */
export function cell(value, {
  key, index, state = '', label, onclick, disabled, mark = '',
}) {
  return h('div', { class: `cell ${state}`, 'data-key': key ?? value }, [
    h('span', { class: 'mark' }, mark),
    h('button', {
      class: 'tile', type: 'button', onclick, disabled, 'aria-label': label ?? `${value}, posição ${index}`,
    }, String(value)),
    index === undefined ? null : h('span', { class: 'index' }, String(index)),
  ]);
}

const POLES = ['A', 'B', 'C'];

/** Três hastes de Hanói. poles = { A: [3, 2, 1], B: [], C: [] }, do fundo para o topo. */
export function hanoiBoard(discs, onPick) {
  const element = h('div', { class: 'hanoi' });
  const render = (poles, held) => {
    element.replaceChildren(...POLES.map((name) => h('button', {
      type: 'button',
      class: `pole ${held === name ? 'held' : ''}`,
      onclick: () => onPick(name),
      'aria-pressed': String(held === name),
      'aria-label': `Haste ${name}: ${poles[name].length ? `discos ${[...poles[name]].reverse().join(', ')} do topo para o fundo` : 'vazia'}`,
    }, [
      h('span', { class: 'discs', style: `--n:${discs}` }, poles[name].map((disc) => h('span', {
        class: `disc ${disc % 2 ? 'odd' : 'even'}`, 'data-key': `d${disc}`, style: `--size:${disc / discs}`,
      }, String(disc)))),
      h('span', { class: 'pole-name' }, name),
    ])));
  };
  return { element, render };
}

export const newTower = (discs) => ({
  A: Array.from({ length: discs }, (_, i) => discs - i), B: [], C: [],
});
export const top = (pole) => pole[pole.length - 1];
