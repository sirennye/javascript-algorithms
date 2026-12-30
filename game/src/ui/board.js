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
