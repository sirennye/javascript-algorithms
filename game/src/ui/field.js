import { h } from './dom';

/**
 * Fundo da página inicial: um grafo que deriva devagar. De tempos a tempos corre nele uma pesquisa
 * em largura a sério, a partir do nó mais perto do cursor, e cada nó acende-se à distância certa.
 */
const REACH = 168;
const HOP = 260;
const GLOW = 1500;
const EVERY = 5200;
const FRAME = 1000 / 30;

function bfs(nodes, start) {
  const level = nodes.map(() => Infinity);
  const parent = nodes.map(() => -1);
  level[start] = 0;
  const queue = [start];
  for (let at = 0; at < queue.length; at += 1) {
    const from = queue[at];
    nodes.forEach((node, to) => {
      if (level[to] !== Infinity || Math.hypot(node.x - nodes[from].x, node.y - nodes[from].y) > REACH) return;
      level[to] = level[from] + 1;
      parent[to] = from;
      queue.push(to);
    });
  }
  return { level, parent };
}

export function graphField({ still }) {
  const canvas = h('canvas', { class: 'field', 'aria-hidden': 'true' });
  const pen = canvas.getContext('2d');
  let nodes = [];
  let [width, height] = [0, 0];
  let wave = null;
  let begun = 0;
  let last = 0;
  let running = false;
  let paused = still;
  const mouse = { x: null, y: null };

  const search = (now) => {
    const x = mouse.x === null ? width * Math.random() : mouse.x;
    const y = mouse.y === null ? height * Math.random() : mouse.y;
    let start = 0;
    nodes.forEach((node, index) => {
      if (Math.hypot(node.x - x, node.y - y) < Math.hypot(nodes[start].x - x, nodes[start].y - y)) start = index;
    });
    wave = bfs(nodes, start);
    begun = now;
  };

  const heat = (index, now) => {
    if (!wave || index < 0) return 0;
    const age = now - begun - wave.level[index] * HOP;
    return age < 0 || age > GLOW ? 0 : Math.min(1, age / 160) * (1 - age / GLOW);
  };

  const draw = (now) => {
    pen.clearRect(0, 0, width, height);
    pen.lineWidth = 1;
    nodes.forEach((one, a) => {
      for (let b = a + 1; b < nodes.length; b += 1) {
        const two = nodes[b];
        const far = Math.hypot(one.x - two.x, one.y - two.y);
        if (far < REACH) {
          const tree = wave && (wave.parent[a] === b || wave.parent[b] === a);
          const hot = tree ? Math.min(heat(a, now) + heat(b, now), 1) : 0;
          pen.strokeStyle = hot ? `rgba(98, 224, 242, ${0.1 + hot * 0.5})` : `rgba(140, 156, 220, ${0.2 * (1 - far / REACH)})`;
          pen.beginPath();
          pen.moveTo(one.x, one.y);
          pen.lineTo(two.x, two.y);
          pen.stroke();
        }
      }
    });
    nodes.forEach((node, index) => {
      const hot = heat(index, now);
      pen.fillStyle = hot ? `rgba(98, 224, 242, ${0.35 + hot * 0.65})` : 'rgba(150, 166, 226, .38)';
      pen.beginPath();
      pen.arc(node.x, node.y, 2.2 + hot * 1.8, 0, Math.PI * 2);
      pen.fill();
    });
  };

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio, 2);
    [width, height] = [window.innerWidth, window.innerHeight];
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    const amount = Math.round(Math.min(64, Math.max(22, (width * height) / 19000)));
    nodes = Array.from({ length: amount }, () => ({
      x: Math.random() * width, y: Math.random() * height, dx: (Math.random() - 0.5) * 9, dy: (Math.random() - 0.5) * 9,
    }));
    wave = null;
    draw(0);
  };

  const move = (event) => Object.assign(mouse, { x: event.clientX, y: event.clientY });
  const step = (now) => {
    if (!canvas.isConnected) {
      running = false;
      window.removeEventListener('resize', fit);
      window.removeEventListener('pointermove', move);
      return;
    }
    if (paused) {
      running = false;
      return;
    }
    requestAnimationFrame(step);
    if (now - last < FRAME) return;
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    nodes.forEach((node) => {
      Object.assign(node, { x: node.x + node.dx * seconds, y: node.y + node.dy * seconds });
      if (node.x < 0 || node.x > width) node.dx = Math.abs(node.dx) * (node.x < 0 ? 1 : -1);
      if (node.y < 0 || node.y > height) node.dy = Math.abs(node.dy) * (node.y < 0 ? 1 : -1);
    });
    if (now - begun > EVERY) search(now);
    draw(now);
  };
  const run = () => {
    if (paused || running) return;
    running = true;
    requestAnimationFrame(step);
  };

  window.addEventListener('resize', fit);
  window.addEventListener('pointermove', move, { passive: true });
  fit();
  run();
  return {
    element: canvas,
    pause(yes) {
      paused = yes;
      if (yes) {
        wave = null;
        draw(0);
      }
      run();
    },
  };
}
