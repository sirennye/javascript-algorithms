import { h } from './dom';

/** Desenho pequeno de cada estrutura, em traço de 1,5. `a` é a parte que leva a cor de destaque. */
const box = (x, y, w = 8, tall = 8, kind = '') => `<rect class="${kind}" x="${x}" y="${y}" width="${w}" height="${tall}" rx="1.5"/>`;
const dot = (x, y, kind = '') => `<circle class="${kind}" cx="${x}" cy="${y}" r="3"/>`;
const path = (d, kind = '') => `<path class="${kind}" d="${d}"/>`;

const GLYPHS = {
  1: path('M6 4v24h36') + path('M6 28C22 27 32 20 38 5', 'a') + path('M6 28C16 20 28 18 41 17'),
  2: box(8, 3, 32, 26) + box(14, 8, 20, 16) + box(20, 13, 8, 6, 'a'),
  3: box(6, 20, 6, 9) + box(16, 15, 6, 14) + box(26, 9, 6, 20) + box(36, 3, 6, 26, 'a'),
  4: box(3, 11, 10, 10) + box(19, 11, 10, 10) + box(35, 11, 10, 10, 'a') + path('M13 16h6M29 16h6'),
  5: path('M12 4v24h24V4') + box(16, 20, 16, 4) + box(16, 13, 16, 4) + box(16, 6, 16, 4, 'a'),
  6: path('M22 8l-8 7M26 8l8 7M12 20l-3 4M16 20l3 4') + dot(24, 6, 'a') + dot(13, 17) + dot(35, 17) + dot(8, 27) + dot(20, 27),
  7: path('M24 3L6 29h36z') + path('M15 16h18M10.500 22.500h27M24 16v6.500M18 22.500V29M30 22.500V29') + path('M24 3l-9 13h18z', 'a'),
  8: box(4, 3, 9, 7) + box(4, 13, 9, 7) + box(4, 23, 9, 7) + path('M13 16.500h8M30 16.500h6') + box(21, 13, 9, 7, 'a') + box(36, 13, 9, 7),
  9: path('M10 9l13 6M10 9l3 16M23 15l-10 10M23 15l14-9M23 15l12 10M13 25h22') + dot(9, 8) + dot(24, 15, 'a') + dot(38, 6) + dot(12, 26) + dot(36, 26),
  10: [0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3, 4].map((column) => ((row * 3 + column * 2) % 7 === 0
    ? box(7 + column * 7.2, 3 + row * 7, 5, 5, 'a') : `<circle class="z" cx="${9.500 + column * 7.2}" cy="${5.500 + row * 7}" r=".9"/>`))).join(''),
};

export function glyph(id) {
  const element = h('span', { class: 'glyph', 'aria-hidden': 'true' });
  element.innerHTML = `<svg viewBox="0 0 48 32">${GLYPHS[id]}</svg>`;
  return element;
}

/** O sinal do jogo: o Q de AlgoQuest, um nó com um ponteiro a sair. */
export function mark() {
  const element = h('span', { class: 'logo-q', 'aria-hidden': 'true' });
  element.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7.5"/><path d="M13 13l8 8M21 16.5V21h-4.5"/></svg>';
  return element;
}
