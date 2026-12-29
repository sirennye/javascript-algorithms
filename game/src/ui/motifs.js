/** Um desenho por mundo. Classes: a = cobalto, b = amarelo, c = azul claro, l = só linha. */
const bars = [22, 38, 30, 54, 46].map((height, i) => (
  `<rect class="${i === 3 ? 'b' : 'a'}" x="${19 + i * 13}" y="${76 - height}" width="10" height="${height}"/>`
)).join('');
const node = (x, y, kind = 'a', r = 8) => `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>`;
const line = (...points) => `<polyline class="l" points="${points.join(' ')}"/>`;
const box = (x, y, kind = 'a', width = 14, height = 14) => (
  `<rect class="${kind}" x="${x}" y="${y}" width="${width}" height="${height}"/>`
);

export const MOTIFS = {
  1: `${line(20, 78, 80, 78)}${line(22, 20, 22, 78)}<path class="c" d="M22 78Q58 74 78 24V78Z"/><path class="l" d="M22 78Q58 74 78 24"/><path class="l" d="M22 78Q36 60 78 56"/>${node(78, 24, 'b', 6)}`,
  2: `${box(47, 24, 'c', 6, 50)}${box(36, 38, 'b', 28, 11)}${box(28, 50, 'a', 44, 11)}${box(20, 62, 'b', 60, 11)}${box(15, 74, 'a', 70, 5)}`,
  3: bars,
  4: `${line(24, 50, 78, 50)}${box(16, 41, 'a', 18, 18)}${box(41, 41, 'b', 18, 18)}${box(66, 41, 'a', 18, 18)}<path class="l" d="M25 41Q50 8 75 41"/>`,
  5: `${[0, 1, 2, 3].map((i) => box(24, 64 - i * 13, i === 3 ? 'b' : 'a', 24, 11)).join('')}${[0, 1, 2].map((i) => node(62 + (i % 2) * 6, 32 + i * 19, i ? 'c' : 'b', 8)).join('')}`,
  6: `${line(50, 26, 32, 48, 22, 72)}${line(32, 48, 42, 72)}${line(50, 26, 68, 48, 78, 72)}${node(50, 26, 'b', 9)}${node(32, 48)}${node(68, 48)}${node(22, 72, 'c', 7)}${node(42, 72, 'c', 7)}${node(78, 72, 'c', 7)}`,
  7: `<path class="c" d="M50 18L84 78H16Z"/>${line(50, 34, 36, 54)}${line(50, 34, 64, 54)}${node(50, 34, 'b', 9)}${node(36, 54)}${node(64, 54)}${node(30, 70, 'a', 5)}${node(44, 70, 'a', 5)}${node(58, 70, 'a', 5)}`,
  8: `${[0, 1, 2, 3].map((i) => box(20, 22 + i * 14, i % 2 ? 'c' : 'a')).join('')}${line(34, 29, 78, 29)}${line(34, 57, 60, 57)}${box(46, 23, 'b', 12, 12)}${box(68, 23, 'b', 12, 12)}${box(54, 51, 'b', 12, 12)}`,
  9: `${line(24, 34, 52, 22, 78, 42, 66, 74, 32, 72, 24, 34)}${line(52, 22, 32, 72)}${line(24, 34, 78, 42)}${node(24, 34)}${node(52, 22, 'b', 9)}${node(78, 42)}${node(66, 74, 'c')}${node(32, 72)}`,
  10: [0, 1, 2, 3, 4].flatMap((y) => [0, 1, 2, 3, 4].map((x) => (
    box(18 + x * 13, 18 + y * 13, {
      '1,0': 'b', '3,1': 'a', '0,2': 'a', '4,3': 'b', '2,4': 'a',
    }[`${x},${y}`] || 'o', 11, 11)
  ))).join(''),
};

/** Azulejo em duas camadas: o esboço e, por cima, a parte já pintada (0 a 1). */
export function tileSvg(world, painted) {
  const corners = [[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => (
    `<circle class="corner" cx="${x}" cy="${y}" r="13"/><circle class="corner-dot" cx="${x}" cy="${y}" r="6"/>`
  )).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${corners}
    <g class="sketch">${MOTIFS[world]}</g>
    <clipPath id="tinta-${world}"><rect x="0" y="${84 - 68 * painted}" width="100" height="100"/></clipPath>
    <g class="glaze" clip-path="url(#tinta-${world})">${MOTIFS[world]}</g></svg>`;
}
