/** Cria um elemento: h('button', { class: 'x', onclick }, 'texto', outroElemento). */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  Object.entries(props).forEach(([key, value]) => {
    if (value === undefined || value === null || value === false) return;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else element.setAttribute(key, value === true ? '' : value);
  });
  element.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return element;
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Anima os elementos com data-key da posição antiga para a nova (FLIP). */
export function moveSmoothly(container, change) {
  const items = () => [...container.querySelectorAll('[data-key]')];
  const before = new Map(items().map((item) => [item.dataset.key, item.getBoundingClientRect()]));
  change();
  if (calm.matches) return;
  items().forEach((item) => {
    const old = before.get(item.dataset.key);
    if (!old) return;
    const now = item.getBoundingClientRect();
    const x = old.left - now.left;
    const y = old.top - now.top;
    if (!x && !y) return;
    const lift = Math.abs(y) < 4 ? -Math.min(46, Math.abs(x) / 2) : 0;
    item.animate([
      { translate: `${x}px ${y}px` },
      { translate: `${x / 2}px ${y / 2 + lift}px` },
      { translate: '0 0' },
    ], { duration: 340, easing: 'ease-in-out' });
  });
}

export function shake(element) {
  if (!element || calm.matches) return;
  element.animate(
    [{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '-3px' }, { translate: '0' }],
    { duration: 260 },
  );
}

export const starsText = (count) => `${count} de 3 estrelas`;

export function stars(count) {
  return h(
    'span',
    { class: 'stars', role: 'img', 'aria-label': starsText(count) },
    [1, 2, 3].map((n) => h('i', { class: n <= count ? 'on' : '' }, '★')),
  );
}
