/**
 * Filme de uma pergunta: uma lista de planos. Cada plano guarda onde está cada peça,
 * e o leitor (player.js) anima a passagem de um para o outro.
 * Antes de answer() ficam os planos que se veem ao ler a pergunta. Depois ficam os da solução.
 */
export const WIDTH = 480;
const MIDDLE = WIDTH / 2;

export class Film {
  constructor(height) {
    this.height = height;
    this.items = new Map();
    this.shots = [];
    this.split = null;
  }

  put(id, props) {
    this.items.set(id, { opacity: 1, ...this.items.get(id), ...props });
    return id;
  }

  /** Bloco com valor. x e y são o centro. */
  box(id, x, y, text, props = {}) {
    return this.put(id, {
      kind: 'box', x, y, w: 40, h: 40, text: String(text), tone: 'base', ...props,
    });
  }

  /** Nó redondo. */
  dot(id, x, y, text, props = {}) {
    return this.put(id, {
      kind: 'dot', x, y, r: 19, text: String(text), tone: 'base', ...props,
    });
  }

  text(id, x, y, text, props = {}) {
    return this.put(id, {
      kind: 'text', x, y, text: String(text), size: 20, tone: 'base', anchor: 'middle', ...props,
    });
  }

  /** Ligação entre duas peças, que as segue quando se mexem. */
  link(id, from, to, props = {}) {
    return this.put(id, {
      kind: 'link', from, to, tone: 'base', arrow: true, bend: 0, text: '', ...props,
    });
  }

  /** Linha por pontos [x, y], desenhada aos poucos com reveal de 0 a 1. */
  curve(id, points, props = {}) {
    return this.put(id, {
      kind: 'curve', points, tone: 'base', reveal: 1, ...props,
    });
  }

  tone(tone, ...ids) {
    ids.flat().forEach((id) => this.put(id, { tone }));
  }

  drop(...ids) {
    ids.flat().forEach((id) => this.items.delete(id));
  }

  /** Fila de blocos centrada em x. Devolve os ids. */
  row(prefix, values, {
    x = MIDDLE, y = 60, w = 40, gap = 6, index = null, ...props
  } = {}) {
    const step = w + gap;
    return values.map((value, at) => this.box(`${prefix}${at}`, x + (at - (values.length - 1) / 2) * step, y, value, {
      w, h: Math.min(w, 40), sub: index === null ? '' : String(at + index), ...props,
    }));
  }

  /** Troca as posições de duas peças. */
  swap(a, b) {
    const [first, second] = [this.items.get(a), this.items.get(b)];
    const at = ({ x, y, sub = '' }) => ({ x, y, sub });
    const [one, two] = [at(first), at(second)];
    this.put(a, two);
    this.put(b, one);
  }

  /** Árvore { key, left, right }: x pela ordem em-ordem, y pela profundidade. */
  tree(root, {
    y = 40, dy = 54, left = 34, right = WIDTH - 34, r = 19, prefix = 'n', extra = () => ({}),
  } = {}) {
    const places = [];
    const visit = (node, depth, parent) => {
      if (!node) return;
      visit(node.left, depth + 1, node);
      places.push({ node, depth, parent });
      visit(node.right, depth + 1, node);
    };
    visit(root, 0, null);
    const step = Math.min(64, (right - left) / Math.max(1, places.length - 1));
    const start = (left + right) / 2 - (step * (places.length - 1)) / 2;
    const present = new Set();
    places.forEach(({ node, depth, parent }, at) => {
      const id = `${prefix}${node.key}`;
      this.dot(id, start + at * step, y + depth * dy, node.label ?? node.key, {
        r, tone: this.items.get(id)?.tone || 'base', ...extra(node),
      });
      if (parent) {
        present.add(`${id}^`);
        this.link(`${id}^`, `${prefix}${parent.key}`, id, { arrow: false });
      }
    });
    [...this.items.keys()].forEach((id) => {
      if (id.startsWith(prefix) && id.endsWith('^') && !present.has(id)) this.items.delete(id);
    });
  }

  /** Grafo: nodes = { nome: [x, y] }, edges = [[a, b, peso]]. */
  graph(nodes, edges, { directed = true, r = 19 } = {}) {
    Object.entries(nodes).forEach(([name, [x, y]]) => this.dot(`g${name}`, x, y, name, { r, above: y < 60 }));
    edges.forEach(([a, b, weight]) => this.link(`${a}-${b}`, `g${a}`, `g${b}`, {
      arrow: directed, text: weight === undefined ? '' : String(weight).replace('-', '−'),
    }));
  }

  /** Matriz de células pequenas. Os ids são prefixo + linha + ',' + coluna. */
  grid(prefix, rows, {
    x = MIDDLE, y = 40, w = 34, tone = () => 'base',
  } = {}) {
    rows.forEach((row, i) => row.forEach((value, j) => {
      this.box(`${prefix}${i},${j}`, x + (j - (row.length - 1) / 2) * (w + 3), y + i * (w + 3), value, {
        w, h: w, tone: tone(value, i, j), flat: true,
      });
    }));
  }

  /** Fecha um plano, com a legenda e o tempo que fica no ecrã. */
  shot(caption, ms = 1300) {
    this.shots.push({
      caption, ms, items: new Map([...this.items].map(([id, item]) => [id, { ...item }])),
    });
  }

  answer() {
    this.split = this.shots.length;
  }
}

/** Corre a cena e devolve { height, ask, solve, result }. */
export function makeFilm({ height, draw }) {
  const film = new Film(height);
  const result = draw(film);
  return {
    height, result, ask: film.shots.slice(0, film.split), solve: film.shots.slice(film.split),
  };
}
