const range = (size, make = (index) => index) => Array.from({ length: size }, (_, index) => make(index));
const signed = (value) => (value < 0 ? `(−${-value})` : value);
const minus = (value) => (value === Infinity ? '∞' : String(value).replace('-', '−'));

const PLACES = {
  0: [45, 105], 1: [150, 45], 3: [150, 165], 2: [280, 45], 4: [280, 165], 5: [420, 45], 6: [420, 165],
};
const NEXT = {
  0: [1, 3], 1: [2, 4], 2: [5], 3: [4], 4: [2, 6], 5: [], 6: [5],
};
const edgesOf = (next) => Object.entries(next).flatMap(([a, list]) => list.map((b) => [Number(a), b]));

/** O grafo dos percursos, a desenhar-se arco a arco. */
function drawGraph(film, question) {
  film.graph(PLACES, []);
  film.shot('Sete nós.', 900);
  film.graph(PLACES, edgesOf(NEXT));
  film.shot('Cada arco só se percorre no sentido da seta.', 1500);
  film.tone('pivot', 'g0');
  film.shot(question, 1800);
  film.answer();
}
/** Resultado a crescer na linha de baixo. */
const output = (film, list, y = 235) => film.box(`o${list.length - 1}`, 80 + (list.length - 1) * 48, y, list.at(-1), { tone: 'low', h: 32 });

const line = (film, order, next, y = 150) => {
  order.forEach((node, index) => film.put(`g${node}`, { x: 50 + index * 95, y }));
  edgesOf(next).forEach(([a, b]) => {
    const gap = order.indexOf(b) - order.indexOf(a);
    film.put(`${a}-${b}`, { bend: Math.abs(gap) === 1 && gap > 0 ? 0 : -Math.min(55, Math.abs(gap) * 20), tone: gap > 0 ? 'low' : 'high' });
  });
};
const TOPO = {
  0: [2], 1: [2, 3], 2: [4], 3: [4], 4: [],
};
const TOPO_PLACES = {
  0: [90, 45], 1: [90, 175], 2: [240, 45], 3: [240, 175], 4: [390, 110],
};

/** Dijkstra passo a passo. Devolve { order, dist, parent }. */
function dijkstra(film, nodes, edges, start, { directed, ms = 1300 }) {
  const dist = Object.fromEntries(nodes.map((node) => [node, Infinity]));
  const parent = {};
  const order = [];
  dist[start] = 0;
  const label = () => nodes.forEach((node) => film.put(`g${node}`, { sub: minus(dist[node]) }));
  label();
  film.shot('Distâncias: 0 na origem, ∞ nos outros.', 1500);
  while (order.length < nodes.length) {
    const near = nodes.filter((node) => !order.includes(node)).reduce((a, b) => (dist[b] < dist[a] ? b : a));
    order.push(near);
    film.tone('pivot', `g${near}`);
    const better = [];
    edges.forEach(([a, b, weight]) => {
      let to = null;
      if (a === near) to = b;
      else if (!directed && b === near) to = a;
      if (to === null || order.includes(to) || dist[near] + weight >= dist[to]) return;
      dist[to] = dist[near] + weight;
      if (parent[to]) film.tone('base', parent[to].id);
      parent[to] = { from: near, id: `${a}-${b}` };
      film.tone('pivot', `${a}-${b}`);
      better.push(`${to} (${dist[to]})`);
    });
    label();
    film.shot(`Sai ${near}, com distância ${dist[near]}.${better.length ? ` Melhora ${better.join(' e ')}.` : ''}`, ms);
    film.tone('low', `g${near}`);
  }
  return { order, dist, parent };
}

const BIG = {
  0: [28, 110],
  1: [115, 40],
  7: [115, 180],
  2: [235, 40],
  8: [185, 110],
  6: [235, 180],
  3: [350, 40],
  5: [350, 180],
  4: [450, 110],
};
const BIG_EDGES = [
  [0, 1, 4], [0, 7, 8], [1, 2, 8], [1, 7, 11], [2, 3, 7], [2, 5, 4], [2, 8, 2],
  [3, 4, 9], [3, 5, 3], [4, 5, 10], [5, 6, 2], [6, 7, 1], [6, 8, 6], [7, 8, 7],
];
const ABC = {
  A: [45, 105], B: [180, 40], C: [180, 170], D: [310, 105], E: [435, 105],
};
const ABC_EDGES = [['A', 'B', 4], ['A', 'C', 1], ['C', 'B', 2], ['B', 'D', 5], ['C', 'D', 8], ['D', 'E', 3]];

/** Passagens do Bellman-Ford, pela ordem dada. Para quando nada melhora. */
function bellman(film, nodes, edges, start, passes, ms = 900) {
  const dist = Object.fromEntries(nodes.map((node) => [node, Infinity]));
  dist[start] = 0;
  const label = () => nodes.forEach((node) => film.put(`g${node}`, { sub: minus(dist[node]) }));
  label();
  film.tone('base', nodes.map((node) => `g${node}`));
  film.shot('Distâncias: 0 na origem, ∞ nos outros.', 1500);
  for (let pass = 1; pass <= passes; pass += 1) {
    let changed = false;
    edges.forEach(([a, b, weight]) => {
      const id = `${a}-${b}`;
      const better = dist[a] + weight < dist[b];
      film.tone(better ? 'low' : 'high', id);
      if (better) {
        dist[b] = dist[a] + weight;
        changed = true;
        film.tone('low', `g${b}`);
        label();
      }
      let text = `${a}→${b}: não melhora.`;
      if (dist[a] === Infinity) text = `${a}→${b}: o ${a} ainda está a ∞.`;
      if (better) text = `${a}→${b}: a distância de ${b} passa a ${minus(dist[b])}.`;
      film.shot(`Passagem ${pass}. ${text}`, ms);
      film.tone('base', id, `g${b}`);
    });
    if (!changed) break;
  }
  return dist;
}

const abc = (question, finish) => ({
  height: 235,
  draw(film) {
    film.graph(ABC, ABC_EDGES);
    film.shot('Rede dirigida, com um peso em cada arco.', 1500);
    film.tone('pivot', 'gA');
    film.shot(question, 1800);
    film.answer();
    film.tone('base', 'gA');
    return finish(film, dijkstra(film, Object.keys(ABC), ABC_EDGES, 'A', { directed: true, ms: 1700 }));
  },
});

/** Floyd-Warshall sobre uma matriz, a mostrar cada melhoria. */
function floyd(film, matrix, y) {
  const size = matrix.length;
  const paint = (k) => film.grid('m', matrix.map((row) => row.map(minus)), {
    y, w: 40, tone: (_, i, j) => (i === k || j === k ? 'wait' : 'base'),
  });
  paint(-1);
  range(size).forEach((k) => {
    paint(k);
    film.shot(`Passar pelo nó ${k}: compara com a linha e a coluna ${k}.`, 1300);
    range(size).forEach((i) => range(size).forEach((j) => {
      if (matrix[i][k] + matrix[k][j] >= matrix[i][j]) return;
      const sum = matrix[i][k] + matrix[k][j];
      const text = `D[${i}][${j}]: ${minus(matrix[i][k])} + ${signed(matrix[k][j])} = ${minus(sum)}, melhor que ${minus(matrix[i][j])}.`;
      // eslint-disable-next-line no-param-reassign
      matrix[i][j] = sum;
      paint(k);
      film.tone('low', `m${i},${j}`);
      film.shot(text, 1700);
    }));
  });
  paint(-1);
  return matrix;
}

export default {
  'graf-01': {
    height: 255,
    draw(film) {
      drawGraph(film, 'A BFS começa no 0 e usa uma fila.');
      const seen = [0];
      const queue = [0];
      const order = [];
      while (queue.length) {
        const node = queue.shift();
        order.push(node);
        film.tone('pivot', `g${node}`);
        output(film, order);
        const fresh = NEXT[node].filter((next) => !seen.includes(next));
        fresh.forEach((next) => {
          seen.push(next);
          queue.push(next);
          film.tone('wait', `g${next}`);
          film.tone('pivot', `${node}-${next}`);
        });
        film.shot(`Sai o ${node}. Fila: ${queue.length ? queue.join(', ') : 'vazia'}.`, 1500);
        film.tone('low', `g${node}`);
      }
      film.shot(`Ordem da BFS: ${order.join(', ')}.`, 2200);
      return order;
    },
  },
  'graf-02': {
    height: 255,
    draw(film) {
      drawGraph(film, 'A DFS começa no 0 e vai o mais fundo que puder.');
      const order = [];
      const visit = (node, from) => {
        order.push(node);
        if (from !== null) film.tone('pivot', `${from}-${node}`);
        film.tone('pivot', `g${node}`);
        output(film, order);
        film.shot(`Visita o ${node}.`, 1100);
        NEXT[node].filter((next) => !order.includes(next)).forEach((next) => {
          if (!order.includes(next)) visit(next, node);
        });
        film.tone('low', `g${node}`);
        film.shot(from === null ? 'Tudo visitado.' : `O ${node} não tem mais vizinhos por visitar. Volta ao ${from}.`, 900);
      };
      visit(0, null);
      film.shot(`Ordem da DFS: ${order.join(', ')}.`, 2200);
      return order;
    },
  },
  'graf-03': {
    height: 225,
    draw(film) {
      drawGraph(film, 'Queres ir do 0 ao 6 com o menor número de arcos.');
      let front = [0];
      const parent = { 0: null };
      let level = 0;
      while (front.length) {
        front.forEach((node) => film.put(`g${node}`, { sub: String(level), tone: 'low' }));
        film.shot(`A distância ${level}: ${front.join(', ')}.`, 1500);
        const next = [];
        front.forEach((node) => NEXT[node].forEach((to) => {
          if (to in parent) return;
          parent[to] = node;
          next.push(to);
        }));
        front = next;
        level += 1;
      }
      let distance = 0;
      const path = [6];
      while (parent[path[0]] !== null) {
        film.tone('pivot', `${parent[path[0]]}-${path[0]}`, `g${path[0]}`);
        path.unshift(parent[path[0]]);
        distance += 1;
      }
      film.tone('pivot', 'g0');
      film.shot(`${path.join(' → ')}: ${distance} arcos.`, 2400);
      return distance;
    },
  },
  'graf-04': {
    height: 275,
    draw(film) {
      const next = {
        0: [1, 3], 1: [2, 4], 2: [], 3: [4], 4: [2],
      };
      Object.entries(next).forEach(([node, list], row) => {
        film.box(`v${node}`, 90, 30 + row * 46, node, { tone: 'ghost' });
        list.forEach((to, index) => {
          film.box(`e${node},${to}`, 180 + index * 80, 30 + row * 46, to);
          film.link(`e${node},${to}^`, index ? `e${node},${list[index - 1]}` : `v${node}`, `e${node},${to}`);
        });
      });
      film.shot('Listas de adjacências: |V| = 5 nós, |E| = 6 arcos.', 1800);
      film.tone('pivot', 'v0');
      film.shot('Quanto trabalho dá percorrer o grafo todo?');
      film.answer();
      film.tone('ghost', 'v0');
      let nodes = 0;
      let arcs = 0;
      const count = () => film.text('n', 460, 260, `${nodes} nós + ${arcs} arcos`, { anchor: 'end', tone: 'pivot' });
      Object.entries(next).forEach(([node, list]) => {
        nodes += 1;
        count();
        film.tone('pivot', `v${node}`);
        film.shot(`Visita o ${node} uma vez.`, 700);
        list.forEach((to) => {
          arcs += 1;
          count();
          film.tone('low', `e${node},${to}`);
          film.shot('E percorre a lista dele uma vez.', 550);
        });
      });
      film.shot('Cada nó uma vez e cada arco uma vez: O(|V| + |E|).', 2400);
    },
  },
  'graf-05': {
    height: 250,
    draw(film) {
      const next = [[1, 2, 4], [0], [0, 3, 4], [2], [0, 2]];
      const w = 32;
      film.text('q', 240, 20, 'O 2 e o 4 estão ligados?', { tone: 'pivot' });
      film.shot('A mesma pergunta, muitas vezes.');
      film.box('a', 120, 135, '?', {
        w: 160, h: 160, tone: 'ghost', size: 40,
      });
      film.box('b', 360, 135, '?', {
        w: 160, h: 160, tone: 'ghost', size: 40,
      });
      film.shot('Como é que guardas o grafo para responder depressa?');
      film.answer();
      film.drop('a', 'b');
      film.grid('m', next.map((list) => range(5, (j) => Number(list.includes(j)))), { x: 115, y: 70, w });
      film.text('t1', 115, 243, 'matriz', { size: 18 });
      next.forEach((list, row) => {
        film.box(`v${row}`, 265, 70 + row * 37, row, { w, h: w, tone: 'ghost' });
        list.forEach((to, index) => film.box(`l${row},${index}`, 320 + index * 48, 70 + row * 37, to, { w, h: w }));
      });
      film.text('t2', 340, 243, 'listas', { size: 18 });
      film.shot('À esquerda uma matriz, à direita listas.', 1500);
      film.tone('low', 'm2,4');
      film.shot('Matriz: vês logo M[2][4]. Um passo, O(1).', 1800);
      range(3).forEach((index) => {
        film.tone(index === 2 ? 'low' : 'high', `l2,${index}`);
        film.shot('Lista: percorres os vizinhos do 2 até aparecer o 4.', 850);
      });
      film.shot('Para saber se há ligação, ganha a matriz de adjacências.', 2200);
    },
  },
  'graf-06': {
    height: 215,
    draw(film) {
      const places = {
        A: [50, 50],
        B: [130, 90],
        C: [60, 145],
        D: [205, 45],
        E: [215, 150],
        F: [300, 95],
        G: [370, 45],
        H: [440, 100],
        I: [365, 150],
      };
      const edges = [['A', 'B'], ['B', 'C'], ['E', 'F'], ['G', 'H'], ['H', 'I'], ['G', 'I']];
      film.graph(places, []);
      film.shot('Nove vértices.');
      film.graph(places, edges, { directed: false });
      film.shot('Que grupos estão ligados entre si?', 1700);
      film.answer();
      const seen = [];
      let count = 0;
      const tones = ['low', 'pivot', 'high', 'wait'];
      Object.keys(places).forEach((start) => {
        if (seen.includes(start)) return;
        const group = [];
        const visit = (node) => {
          seen.push(node);
          group.push(node);
          edges.forEach(([a, b]) => {
            if (a === node && !seen.includes(b)) visit(b);
            if (b === node && !seen.includes(a)) visit(a);
          });
        };
        visit(start);
        film.tone(tones[count], group.map((node) => `g${node}`));
        film.tone(tones[count], edges.filter(([a]) => group.includes(a)).map(([a, b]) => `${a}-${b}`));
        count += 1;
        film.text('n', 240, 200, `${count} ${count === 1 ? 'componente' : 'componentes'}`, { tone: 'pivot' });
        film.shot(`Nova DFS a partir de ${start}: chega a ${group.join(', ')}.`, 1700);
      });
      film.shot('Conta quantas vezes tiveste de recomeçar: 4. O D sozinho também conta.', 2200);
      return count;
    },
  },
  'graf-07': {
    height: 265,
    draw(film) {
      film.graph(TOPO_PLACES, edgesOf(TOPO));
      film.shot('Cada seta diz o que tem de vir antes.');
      film.text('name', 20, 235, 'Pilha:', { anchor: 'start' });
      film.shot('Um nó só entra na pilha quando acaba.', 1700);
      film.answer();
      const seen = [];
      const stack = [];
      const visit = (node) => {
        seen.push(node);
        film.tone('pivot', `g${node}`);
        film.shot(`Entra no ${node}.`, 850);
        TOPO[node].forEach((next) => { if (!seen.includes(next)) visit(next); });
        stack.push(node);
        film.tone('low', `g${node}`);
        film.box(`s${node}`, 125 + (stack.length - 1) * 50, 235, node, { tone: 'low' });
        film.shot(`O ${node} já não tem vizinhos por ver: vai para a pilha.`, 1300);
      };
      range(5).forEach((node) => { if (!seen.includes(node)) visit(node); });
      const order = [...stack].reverse();
      film.put('name', { text: 'Invertida:' });
      order.forEach((node, index) => film.put(`s${node}`, { x: 160 + index * 50, tone: 'pivot' }));
      film.shot(`Ao contrário: ${order.join(', ')}.`, 2400);
      return order;
    },
  },
  'graf-08': {
    height: 220,
    draw(film) {
      film.graph(TOPO_PLACES, edgesOf(TOPO));
      film.shot('Numa ordenação topológica, todas as setas apontam para a frente.', 2200);
      film.tone('pivot', '0-2', 'g0', 'g2');
      film.shot('Por exemplo, o 0 tem de vir antes do 2.', 1700);
      film.answer();
      film.tone('base', 'g0', 'g2');
      [[[2, 0, 1, 3, 4], 'há setas para trás: o 2 veio cedo demais.'], [[1, 0, 3, 4, 2], 'a seta 2→4 aponta para trás.'], [[0, 2, 1, 4, 3], 'as setas 1→2 e 3→4 apontam para trás.'], [[0, 1, 2, 3, 4], 'todas as setas apontam para a frente.']].forEach(([order, text]) => {
        line(film, order, TOPO, 140);
        film.shot(`${order.join(', ')}: ${text}`, 2300);
      });
    },
  },
  'graf-09': {
    height: 215,
    draw(film) {
      const places = { A: [80, 105], B: [240, 45], C: [400, 105] };
      const next = [['A', 'B'], ['B', 'C']];
      film.graph(places, next);
      film.shot('Ordenar é pôr os nós em fila, com as setas para a frente.', 1800);
      film.shot('Dá sempre para fazer?', 1300);
      film.answer();
      ['A', 'B', 'C'].forEach((name, index) => film.put(`g${name}`, { x: 100 + index * 140, y: 90 }));
      film.tone('low', 'A-B', 'B-C');
      film.shot('Sem ciclos, há sempre uma ordem: A, B, C.', 1800);
      film.link('C-A', 'gC', 'gA', { tone: 'high', bend: 40 });
      film.shot('Junta C→A e fica um ciclo.', 1700);
      [['B', 'C', 'A'], ['C', 'A', 'B']].forEach((order) => {
        order.forEach((name, index) => film.put(`g${name}`, { x: 100 + index * 140, y: 90 }));
        [['A', 'B'], ['B', 'C'], ['C', 'A']].forEach(([a, b]) => {
          const back = order.indexOf(b) < order.indexOf(a);
          film.put(`${a}-${b}`, { tone: back ? 'high' : 'low', bend: back ? 40 : 0 });
        });
        film.shot('Mudas a ordem e há sempre uma seta para trás.', 1500);
      });
      film.shot('Só os grafos dirigidos sem ciclos têm ordenação topológica.', 2300);
    },
  },
  'cam-01': {
    height: 240,
    draw(film) {
      film.graph(BIG, BIG_EDGES, { directed: false, r: 16 });
      film.shot('Cada ligação tem um custo.', 1500);
      film.tone('pivot', 'g0', 'g4');
      film.shot('Vais do 0 ao 4. Por onde sai mais barato?', 1900);
      film.answer();
      film.tone('base', 'g0', 'g4');
      const nodes = range(9);
      const { dist, parent } = dijkstra(film, nodes, BIG_EDGES, 0, { directed: false, ms: 1500 });
      film.tone('dim', BIG_EDGES.map(([a, b]) => `${a}-${b}`));
      film.tone('base', nodes.map((node) => `g${node}`));
      const path = [4];
      while (parent[path[0]]) {
        film.tone('pivot', parent[path[0]].id, `g${path[0]}`);
        path.unshift(parent[path[0]].from);
      }
      film.tone('pivot', 'g0');
      film.shot(`${path.join('-')}: custo ${dist[4]}.`, 2600);
      return dist[4];
    },
  },
  'cam-02': abc('O A é o primeiro a sair. E depois?', (film, { order }) => {
    film.shot(`Ordem de saída: ${order.join(', ')}.`, 2200);
    return order;
  }),
  'cam-03': abc('Do A ao D há três caminhos possíveis.', (film, { dist }) => {
    film.tone('dim', ABC_EDGES.map(([a, b]) => `${a}-${b}`));
    film.tone('pivot', 'A-C', 'C-B', 'B-D');
    film.shot(`A→C→B→D: 1 + 2 + 5 = ${dist.D}. Os outros dois custam 9.`, 2400);
    return dist.D;
  }),
  'cam-04': {
    height: 225,
    draw(film) {
      const places = {
        A: [60, 105], B: [250, 40], C: [250, 170], D: [420, 40],
      };
      const edges = [['A', 'B', 2], ['A', 'C', 5], ['C', 'B', -4], ['B', 'D', 1]];
      film.graph(places, edges);
      film.shot('Uma rede pequena.');
      film.tone('high', 'C-B');
      film.shot('O arco C→B tem peso negativo. Dá problemas?', 1700);
      film.answer();
      film.put('gA', { sub: '0', tone: 'low' });
      film.put('gB', { sub: '2', tone: 'low' });
      film.put('gC', { sub: '5' });
      film.put('gD', { sub: '3', tone: 'low' });
      film.shot('O Dijkstra fecha B com 2 e D com 3, porque eram os menores.', 2100);
      film.tone('low', 'gC');
      film.shot('Só depois chega ao C e vê que A→C→B custa 5 − 4 = 1. Mas o B já estava fechado.', 2600);
      const dist = bellman(film, ['A', 'B', 'C', 'D'], edges, 'A', 3, 950);
      film.shot(`O Bellman-Ford volta a ver todos os arcos: B = ${dist.B}, D = ${dist.D}.`, 2400);
    },
  },
  'cam-05': {
    height: 245,
    draw(film) {
      const places = {
        1: [50, 105], 2: [190, 40], 3: [340, 40], 4: [190, 180], 5: [430, 180],
      };
      const edges = [[1, 2, 2], [1, 4, -4], [2, 3, -2], [2, 4, 1], [2, 5, 3], [3, 5, 1], [4, 5, 4]];
      film.graph(places, edges);
      film.shot('Há pesos negativos, mas nenhum ciclo negativo.', 1700);
      film.tone('pivot', 'g1');
      film.shot('A origem é o nó 1.');
      film.answer();
      const dist = bellman(film, [1, 2, 3, 4, 5], edges, 1, 4, 850);
      film.tone('low', [1, 2, 3, 4, 5].map((node) => `g${node}`));
      const result = [1, 2, 3, 4, 5].map((node) => dist[node]);
      film.shot(`Nada mudou nesta passagem: [${result.map(minus).join(', ')}].`, 2400);
      return result;
    },
  },
  'cam-06': {
    height: 225,
    draw(film) {
      const places = {
        1: [60, 105], 2: [210, 40], 3: [280, 170], 4: [430, 105],
      };
      const edges = [[3, 4, 1], [2, 3, -2], [1, 2, 2], [1, 3, 5]];
      film.graph(places, edges);
      film.shot('A ordem em que se veem os arcos conta.', 1600);
      edges.forEach(([a, b], index) => {
        film.tone('pivot', `${a}-${b}`);
        film.shot(`${index + 1}.º arco: ${a}→${b}`, 800);
        film.tone('base', `${a}-${b}`);
      });
      film.answer();
      const dist = bellman(film, [1, 2, 3, 4], edges, 1, 1, 1600);
      const result = [1, 2, 3, 4].map((node) => minus(dist[node]));
      film.shot(`Depois de uma passagem: [${result.join(', ')}].`, 2400);
      return result;
    },
  },
  'cam-07': {
    height: 220,
    draw(film) {
      const edges = [['S', 'A', 1], ['A', 'B', -2], ['B', 'A', 1]];
      film.graph({ S: [70, 100], A: [230, 100], B: [400, 100] }, edges);
      film.put('A-B', { bend: -24 });
      film.put('B-A', { bend: -24 });
      film.shot('A→B→A custa −2 + 1 = −1.', 1800);
      film.tone('high', 'A-B', 'B-A');
      film.shot('Cada volta fica mais barata. Como é que o algoritmo dá por isso?', 2000);
      film.answer();
      film.tone('base', 'A-B', 'B-A');
      const dist = { S: 0, A: Infinity, B: Infinity };
      range(3).forEach((pass) => {
        edges.forEach(([a, b, weight]) => { dist[b] = Math.min(dist[b], dist[a] + weight); });
        Object.keys(dist).forEach((node) => film.put(`g${node}`, { sub: minus(dist[node]) }));
        if (pass < 2) film.shot(`Passagem ${pass + 1} de |V| − 1 = 2: A = ${minus(dist.A)}, B = ${minus(dist.B)}.`, 1700);
      });
      film.tone('high', 'gA', 'gB', 'A-B', 'B-A');
      film.shot(`Mais uma: A = ${minus(dist.A)}, B = ${minus(dist.B)}. Ainda melhorou, logo há um ciclo negativo.`, 2600);
    },
  },
  'cam-08': {
    height: 275,
    draw(film) {
      const heap = [[240, 35], [150, 85], [330, 85], [105, 135], [195, 135], [285, 135], [375, 135]];
      heap.forEach(([x, y], index) => {
        film.dot(`h${index}`, x, y, '', { r: 14 });
        if (index) film.link(`h${index}^`, `h${Math.floor((index - 1) / 2)}`, `h${index}`, { arrow: false });
      });
      film.shot('O min-heap dá sempre o nó mais próximo.', 1600);
      film.tone('pivot', 'h0');
      film.shot('Quantas vezes se mexe no heap, e quanto custa cada vez?', 1900);
      film.answer();
      film.tone('base', 'h0');
      const run = (text, path) => {
        path.forEach((node) => {
          film.tone('pivot', `h${node}`);
          film.shot(text, 600);
        });
        film.tone('base', path.map((node) => `h${node}`));
      };
      film.text('a', 240, 190, '|V| saídas × log |V|', { tone: 'low' });
      run('Cada nó sai uma vez: o heap arruma-se de cima para baixo.', [0, 2, 5]);
      film.text('b', 240, 222, '|A| atualizações × log |V|', { tone: 'high' });
      run('Cada arco pode baixar uma distância: arruma-se de baixo para cima.', [3, 1, 0]);
      film.text('c', 240, 254, 'O((|V| + |A|) log |V|)', { tone: 'pivot', size: 23 });
      film.shot('A altura do heap é log |V|. Soma as duas parcelas.', 2600);
    },
  },
  'cam-09': {
    height: 215,
    draw(film) {
      const show = (matrix) => film.grid('m', matrix, { y: 45, w: 46 });
      show(range(3, () => range(3, () => '?')));
      film.shot('D[i][j] é o custo mais curto de i a j.', 1600);
      film.shot('A matriz está pronta. Onde procuras um ciclo negativo?', 2200);
      film.answer();
      const matrix = [[0, 1, Infinity], [Infinity, 0, -3], [1, Infinity, 0]];
      show(matrix.map((row) => row.map(minus)));
      film.tone('low', 'm0,0', 'm1,1', 'm2,2');
      film.shot('Ciclo 0→1→2→0 com pesos 1, −3 e 1: soma −1. A diagonal começa a 0.', 2300);
      range(3).forEach((k) => {
        range(3).forEach((i) => range(3).forEach((j) => {
          matrix[i][j] = Math.min(matrix[i][j], matrix[i][k] + matrix[k][j]);
        }));
        show(matrix.map((row) => row.map(minus)));
        range(3).forEach((i) => film.tone(matrix[i][i] < 0 ? 'high' : 'low', `m${i},${i}`));
        film.shot(`Depois de passar pelo nó ${k}.`, 1500);
      });
      film.shot('Um valor negativo na diagonal: sais de um nó e voltas a ele a ganhar. É um ciclo negativo.', 2700);
    },
  },
  'cam-10': {
    height: 215,
    draw(film) {
      const inf = Infinity;
      const matrix = [[0, 3, 5, inf], [inf, 0, -2, inf], [inf, inf, 0, 4], [inf, inf, inf, 0]];
      film.graph({
        0: [50, 45], 1: [180, 45], 2: [310, 45], 3: [440, 45],
      }, [[0, 1, 3], [1, 2, -2], [0, 2, 5], [2, 3, 4]]);
      film.put('0-2', { bend: 42 });
      film.shot('Quatro nós em linha e um atalho 0→2.', 1700);
      film.tone('pivot', 'g0');
      film.shot('Interessa a linha do nó 0.');
      film.answer();
      film.drop(range(4, (node) => `g${node}`), '0-1', '1-2', '0-2', '2-3');
      floyd(film, matrix, 45);
      film.tone('low', range(4, (j) => `m0,${j}`));
      film.shot(`Linha do nó 0: [${matrix[0].map(minus).join(', ')}].`, 2400);
      return matrix[0];
    },
  },
};
