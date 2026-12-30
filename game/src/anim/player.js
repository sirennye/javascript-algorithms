import { h } from '../ui/dom';
import { WIDTH } from './film';

const MOVE = 520;
/** Atraso entre peças que aparecem no mesmo plano, com um teto para a fila não se arrastar. */
const GAP = 45;
const LATEST = 260;
const NUMBERS = ['x', 'y', 'w', 'h', 'r', 'opacity', 'reveal', 'bend'];
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** Passa um pouco do tamanho certo e volta. */
const pop = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const solid = ({ kind }) => kind === 'box' || kind === 'dot';

/**
 * Peças da mesma fila que se cruzam passam em arcos opostos, para se ver qual foi para onde.
 * Devolve a altura do arco de cada uma.
 */
function crossings(entries) {
  const movers = entries.filter(({ from, to }) => solid(to) && from.x !== undefined && from.opacity > 0
    && Math.abs(from.x - to.x) > 8 && Math.abs(from.y - to.y) < 4);
  return new Map(movers.filter((one) => movers.some((two) => Math.abs(one.to.y - two.to.y) < 4
    && (one.from.x - two.from.x) * (one.to.x - two.to.x) < 0)).map((entry) => {
    const { from, to } = entry;
    const size = to.kind === 'box' ? to.h : to.r * 2;
    const high = Math.min(size * 0.75 + 4, Math.max(0, to.y - size / 2 - 3));
    return [entry, to.x > from.x ? -high : high];
  }));
}

function svg(tag, attributes = {}) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}
const set = (element, attributes) => Object.entries(attributes).forEach(
  ([key, value]) => element.setAttribute(key, value),
);

const PARTS = {
  box: () => [svg('rect', { class: 'under', rx: 6 }), svg('rect', { class: 'face', rx: 6 }), svg('text'), svg('text', { class: 'sub' })],
  dot: () => [svg('circle', { class: 'under' }), svg('circle', { class: 'face' }), svg('text'), svg('text', { class: 'sub' })],
  text: () => [svg('text')],
  link: () => [svg('path', { class: 'line' }), svg('path', { class: 'tip' }), svg('text', { class: 'weight' })],
  curve: () => [svg('path', { class: 'line', pathLength: 1 })],
};

/** Ponto na borda de uma peça, na direção de outra. */
function edge(item, dx, dy) {
  const length = Math.hypot(dx, dy) || 1;
  const reach = item.kind === 'box'
    ? Math.min(item.w / 2 / Math.max(0.001, Math.abs(dx / length)), item.h / 2 / Math.max(0.001, Math.abs(dy / length)))
    : item.r || 0;
  return [item.x + (dx / length) * (reach + 2), item.y + (dy / length) * (reach + 2)];
}

const fitText = (text, width, size) => Math.min(size, (width * 1.62) / Math.max(1, text.length));

const PAINT = {
  box([under, face, label, sub], {
    w, h: tall, text, flat, size = 21, sub: below = '',
  }) {
    const place = { x: -w / 2, width: Math.max(0, w), height: Math.max(0, tall) };
    set(under, { ...place, y: -tall / 2 + (flat ? 0 : 5) });
    set(face, { ...place, y: -tall / 2 });
    set(label, { 'font-size': fitText(text, w, size), dy: '.35em' });
    label.textContent = text;
    set(sub, { y: tall / 2 + 21 });
    sub.textContent = below;
  },
  dot([under, face, label, sub], {
    r, text, sub: below = '', above,
  }) {
    set(under, { r, cy: 4 });
    set(face, { r });
    set(label, { 'font-size': fitText(text, r * 1.7, r), dy: '.35em' });
    label.textContent = text;
    set(sub, { y: above ? -r - 7 : r + 19 });
    sub.textContent = below;
  },
  text([label], { text, size, anchor }) {
    set(label, { 'font-size': size, 'text-anchor': anchor, dy: '.35em' });
    label.textContent = text;
  },
  curve([line], { points, reveal }) {
    set(line, {
      d: points.map(([x, y], index) => `${index ? 'L' : 'M'}${x} ${y}`).join(''), 'stroke-dasharray': `${reveal} 2`,
    });
  },
};

function paintLink([line, tip, label], item, places) {
  const [a, b] = [places.get(item.from), places.get(item.to)];
  if (!a || !b) return;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const length = Math.hypot(dx, dy) || 1;
  // Ponto de controlo: afasta a linha para o lado quando há duas entre os mesmos nós.
  const cx = (a.x + b.x) / 2 - (dy / length) * item.bend * 2;
  const cy = (a.y + b.y) / 2 + (dx / length) * item.bend * 2;
  const [x1, y1] = edge(a, cx - a.x, cy - a.y);
  const [x2, y2] = edge(b, cx - b.x, cy - b.y);
  const angle = Math.atan2(y2 - cy, x2 - cx);
  const back = item.arrow ? 8 : 0;
  set(line, { d: `M${x1} ${y1}Q${cx} ${cy} ${x2 - Math.cos(angle) * back} ${y2 - Math.sin(angle) * back}` });
  const wing = (turn) => `${x2 - Math.cos(angle + turn) * 13} ${y2 - Math.sin(angle + turn) * 13}`;
  set(tip, { d: item.arrow ? `M${x2} ${y2}L${wing(0.45)}L${wing(-0.45)}Z` : '' });
  set(label, {
    x: (a.x + b.x) / 2 - (dy / length) * item.bend, y: (a.y + b.y) / 2 + (dx / length) * item.bend, dy: '.35em',
  });
  label.textContent = item.text;
}

const players = new Set();
let ticking = 0;
function tick(now) {
  ticking = 0;
  players.forEach((player) => player.step(now));
  if (players.size) ticking = requestAnimationFrame(tick);
}

/**
 * Leitor de um filme. play('ask') repete a cena da pergunta; play('solve') mostra a solução uma vez.
 * Só anima enquanto está à vista. Quem prefere menos movimento vê o último plano e avança à mão.
 * Uma capa mostra só o desenho, recortado ao meio, sem legenda nem botão.
 */
export function filmPlayer(film, { cover = false } = {}) {
  const [left, width] = cover ? [WIDTH / 4, WIDTH / 2] : [0, WIDTH];
  const picture = svg('svg', { viewBox: `${left} 0 ${width} ${film.height}`, 'aria-hidden': 'true', 'text-anchor': 'middle' });
  const [links, pieces] = [svg('g'), svg('g')];
  picture.append(links, pieces);
  const caption = h('figcaption');
  const button = h('button', { type: 'button', class: 'film-button' });
  const element = h('figure', { class: cover ? 'film cover' : 'film' }, picture, cover ? null : h('div', { class: 'film-foot' }, caption, button));

  const live = new Map();
  let shots = film.ask;
  let loop = true;
  let at = 0;
  let clock = 0;
  let last = 0;
  let playing = false;
  let visible = false;

  const paint = (part) => {
    const progress = (delay) => Math.max(0, Math.min(1, (clock - delay) / MOVE));
    const places = new Map();
    const moved = new Set();
    live.forEach((entry, id) => {
      const {
        from, to, now, delay = 0,
      } = entry;
      const time = progress(delay);
      const t = ease(time);
      if (entry.fresh || NUMBERS.some((key) => to[key] !== undefined && from[key] !== to[key])) moved.add(id);
      NUMBERS.forEach((key) => {
        if (to[key] !== undefined) now[key] = from[key] === undefined ? to[key] : from[key] + (to[key] - from[key]) * t;
      });
      if (entry.arc) now.y += Math.sin(t * Math.PI) * entry.arc;
      entry.scale = entry.born ? 0.5 + pop(time) * 0.5 : 1;
      places.set(id, { ...to, ...now });
    });
    live.forEach((entry, id) => {
      const item = places.get(id);
      // As peças paradas já estão pintadas.
      if (!moved.has(id) && !(item.kind === 'link' && (moved.has(item.from) || moved.has(item.to)))) return;
      entry.fresh = false;
      entry.group.style.opacity = item.opacity;
      if (item.x !== undefined) entry.group.setAttribute('transform', `translate(${item.x} ${item.y})${entry.scale === 1 ? '' : ` scale(${entry.scale})`}`);
      if (item.kind === 'link') paintLink(entry.parts, item, places);
      else PAINT[item.kind](entry.parts, item);
      if (part && item.opacity === 0 && !shots[at].items.has(id)) {
        entry.group.remove();
        live.delete(id);
      }
    });
  };

  const show = (index, jump) => {
    at = index;
    clock = jump ? MOVE + LATEST : 0;
    let born = 0;
    const { items } = shots[at];
    items.forEach((item, id) => {
      let entry = live.get(id);
      if (!entry) {
        const parts = PARTS[item.kind]();
        const group = svg('g');
        group.append(...parts);
        // Os lugares vazios ficam por trás das peças que lá vão parar.
        if (item.tone === 'ghost') pieces.prepend(group);
        else (item.kind === 'link' || item.kind === 'curve' ? links : pieces).append(group);
        entry = { group, parts, now: { opacity: 0 } };
        live.set(id, entry);
      }
      entry.group.setAttribute('class', `${item.kind} ${item.tone}`);
      entry.fresh = true;
      entry.from = { ...entry.now };
      entry.to = item;
      entry.born = solid(item) && !entry.from.opacity && !jump;
      entry.delay = entry.born ? Math.min(LATEST, born * GAP) : 0;
      if (entry.born) born += 1;
    });
    live.forEach((entry, id) => {
      if (items.has(id)) return;
      entry.from = { ...entry.now };
      Object.assign(entry, { to: { ...entry.to, opacity: 0 }, delay: 0, born: false });
    });
    const arcs = jump ? new Map() : crossings([...live.values()]);
    live.forEach((entry) => { entry.arc = arcs.get(entry) || 0; });
    caption.textContent = shots[at].caption;
    paint(jump);
  };

  const name = () => {
    if (playing) button.textContent = 'Pausar';
    else button.textContent = calm.matches ? 'Passo seguinte' : ['Animar', 'Ver outra vez'][Number(!loop && at === shots.length - 1)];
  };
  const player = {};
  const refresh = () => {
    const on = playing && visible;
    if (on === players.has(player)) return;
    last = 0;
    if (on) players.add(player);
    else players.delete(player);
    if (on && !ticking) ticking = requestAnimationFrame(tick);
  };
  Object.assign(player, {
    element,
    step(now) {
      if (!element.isConnected) {
        players.delete(player);
        return;
      }
      const before = clock;
      clock += last ? Math.min(100, now - last) : 0;
      last = now;
      if (before < MOVE + LATEST) paint(clock >= MOVE + LATEST);
      const closing = at === shots.length - 1;
      if (clock < Math.max(shots[at].ms, closing ? MOVE + LATEST : 0) + (closing && loop ? 1600 : 0)) return;
      if (at < shots.length - 1) show(at + 1);
      else if (loop) show(0);
      else {
        playing = false;
        name();
        refresh();
      }
    },
    play(part) {
      loop = part === 'ask';
      // A solução arranca do que já está no ecrã.
      shots = loop ? film.ask : film.solve;
      playing = !calm.matches;
      show(calm.matches ? shots.length - 1 : 0, calm.matches);
      name();
      refresh();
    },
  });

  button.addEventListener('click', () => {
    if (calm.matches) {
      show((at + 1) % shots.length, true);
      return;
    }
    if (!playing && !loop && at === shots.length - 1) show(0);
    playing = !playing;
    name();
    refresh();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(element);
  return player;
}
