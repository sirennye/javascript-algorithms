const range = (size, make = (index) => index) => Array.from({ length: size }, (_, index) => make(index));

function insert(root, key) {
  if (!root) return { key };
  const side = key < root.key ? 'left' : 'right';
  return { ...root, [side]: insert(root[side], key) };
}
const KEYS = [50, 30, 70, 20, 40, 60, 80, 35];
const PRE = (node) => (node ? [node.key, ...PRE(node.left), ...PRE(node.right)] : []);
const POST = (node) => (node ? [...POST(node.left), ...POST(node.right), node.key] : []);

/** Pergunta: as chaves por inserir. Solução: a árvore a crescer. Devolve a raiz. */
function growBst(film, question) {
  const ids = film.row('k', KEYS, { y: 30, w: 46 });
  film.shot('As chaves chegam por esta ordem.');
  film.tone('pivot', ids[0]);
  film.shot(question);
  film.answer();
  let root = null;
  KEYS.forEach((key, index) => {
    root = insert(root, key);
    film.drop(ids[index]);
    film.tree(root, { y: 85, dy: 52 });
    film.tone('pivot', `n${key}`);
    film.shot(index ? `Insere ${key}: menor vai para a esquerda, maior para a direita.` : 'A primeira chave é a raiz.', 800);
    film.tone('base', `n${key}`);
  });
  return root;
}

const walkBst = (walk, question, end) => ({
  height: 270,
  draw(film) {
    const root = growBst(film, question);
    const order = walk(root);
    order.forEach((key, index) => {
      film.tone('low', `n${key}`);
      film.box(`o${index}`, 240 + (index - 3.5) * 52, 30, key, { w: 46, tone: 'low' });
      film.shot(`${order.slice(0, index + 1).join(', ')}`, 850);
    });
    film.shot(end, 2200);
    return order;
  },
});

const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
const balance = (node) => height(node.left) - height(node.right);
const rotate = {
  right: (node) => ({ ...node.left, right: { ...node, left: node.left.right } }),
  left: (node) => ({ ...node.right, left: { ...node, right: node.right.left } }),
};

/** Insere numa AVL e conta cada rotação: show(árvore inteira, texto, chave destacada). */
function insertAvl(film, root, key, options) {
  const show = (tree, text, mark, ms) => {
    film.tree(tree, options);
    [...film.items.keys()].filter((id) => /^n\d+$/.test(id)).forEach((id) => film.tone('base', id));
    if (mark !== undefined) film.tone('high', `n${mark}`);
    else film.tone('low', `n${key}`);
    film.shot(text, ms);
  };
  let tree = insert(root, key);
  show(tree, `Insere ${key}.`, undefined, 1200);
  // Procura, de baixo para cima, o primeiro nó desequilibrado no caminho da chave.
  const path = [];
  for (let node = tree; node && node.key !== key; node = key < node.key ? node.left : node.right) path.push(node.key);
  const change = (node, target, make) => {
    if (!node) return node;
    if (node.key === target) return make(node);
    return target < node.key
      ? { ...node, left: change(node.left, target, make) } : { ...node, right: change(node.right, target, make) };
  };
  const find = (node, target) => {
    if (node.key === target) return node;
    return find(target < node.key ? node.left : node.right, target);
  };
  const names = [];
  path.reverse().forEach((target) => {
    const node = find(tree, target);
    const factor = balance(node);
    if (Math.abs(factor) < 2) return;
    const outer = factor > 0 ? 'left' : 'right';
    const other = factor > 0 ? 'right' : 'left';
    const child = node[outer];
    const double = key < child.key === (outer === 'right');
    const letter = { left: 'L', right: 'R' };
    names.push(letter[outer] + letter[double ? other : outer]);
    show(tree, `O ${target} ficou com fator ${factor > 0 ? '+2' : '−2'}. É o caso ${names.at(-1)}.`, target, 1900);
    const word = { left: 'esquerda', right: 'direita' };
    if (double) {
      tree = change(tree, child.key, rotate[outer]);
      show(tree, `Primeiro roda o ${child.key} para a ${word[outer]}.`, child.key, 1800);
    }
    tree = change(tree, target, rotate[other]);
    show(tree, `${double ? 'Depois roda' : 'Roda'} o ${target} para a ${word[other]}.`, target, 1800);
  });
  return { tree, names };
}

/** Heap como array em cima e árvore em baixo, sempre com os mesmos valores. */
function heapView(film, values, base = 0) {
  const spots = [];
  values.forEach((_, index) => {
    const level = Math.floor(Math.log2(index + 1));
    const inLevel = index + 1 - 2 ** level;
    spots.push([((inLevel + 0.5) / 2 ** level) * 440 + 20, 125 + level * 50]);
  });
  const cells = film.row('a', values, {
    y: 35, w: 40, gap: 5, index: base,
  });
  const nodes = values.map((value, index) => {
    const id = film.dot(`h${index}`, ...spots[index], value, { r: 18 });
    if (index) film.link(`${id}^`, `h${Math.floor((index - 1) / 2)}`, id, { arrow: false });
    return id;
  });
  return { cells, nodes };
}
function heapify(film, view, values, start, better, ms) {
  const { cells, nodes } = view;
  const list = values;
  let at = start;
  for (;;) {
    const best = [at, 2 * at + 1, 2 * at + 2]
      .filter((index) => index < list.length)
      .reduce((a, b) => (better(list[b], list[a]) ? b : a));
    film.tone('pivot', cells[at], nodes[at]);
    if (best === at) {
      film.shot(`O ${list[at]} já está bem em relação aos filhos.`, ms);
      film.tone('low', cells[at], nodes[at]);
      return;
    }
    film.tone('high', cells[best], nodes[best]);
    film.shot(`O ${list[at]} troca com o filho ${list[best]}.`, ms);
    [cells, nodes].forEach((ids) => {
      film.swap(ids[at], ids[best]);
      [ids[at], ids[best]] = [ids[best], ids[at]];
    });
    [list[at], list[best]] = [list[best], list[at]];
    // As ligações são entre posições, não entre valores.
    nodes.forEach((id, index) => {
      if (index) film.link(`h${index}^`, nodes[Math.floor((index - 1) / 2)], id, { arrow: false });
    });
    film.tone('low', cells[at], nodes[at]);
    at = best;
    film.shot(`[${list.join(', ')}]`, ms);
  }
}
const buildHeap = (input, better, rule) => ({
  height: 300,
  draw(film) {
    const values = [...input];
    const view = heapView(film, values);
    film.shot('O array e a mesma informação vista como árvore.');
    const last = Math.floor(values.length / 2) - 1;
    film.tone('pivot', view.cells[last], view.nodes[last]);
    film.shot(`${rule} Começa no último nó com filhos.`, 1800);
    film.answer();
    film.tone('base', view.cells, view.nodes);
    film.tone('low', view.cells.slice(last + 1), view.nodes.slice(last + 1));
    for (let index = last; index >= 0; index -= 1) heapify(film, view, values, index, better, 950);
    film.shot(`[${values.join(', ')}]`, 2200);
    return values;
  },
});

const chain = (film, prefix, values, {
  y, left = 60, step = 90, tone = 'base',
}) => {
  const ids = values.map((value, index) => film.box(`${prefix}${index}`, left + index * step, y, value, { w: 46, tone }));
  ids.slice(1).forEach((id, index) => film.link(`${prefix}${index}>`, ids[index], id));
  return ids;
};

/** Tabela de dispersão na horizontal. */
const table = (film, size, y = 130, w = 50) => film.row('t', range(size, () => ''), {
  y, w, index: 0, tone: 'ghost',
});

export default {
  'lst-01': {
    height: 210,
    draw(film) {
      const values = [12, 7, 30, 5, 18];
      film.text('n1', 20, 25, 'Array', { anchor: 'start' });
      film.text('n2', 20, 125, 'Lista ligada', { anchor: 'start' });
      const cells = film.row('a', values, { y: 65, w: 50, index: 0 });
      const nodes = chain(film, 'l', values, { y: 170 });
      film.shot('Os mesmos valores num array e numa lista ligada.');
      film.text('i', 460, 25, 'i = 3', { anchor: 'end', tone: 'pivot' });
      film.shot('Queres o elemento i = 3 em cada um.');
      film.answer();
      film.tone('low', cells[3]);
      film.shot('No array salta logo para A[3]: a posição calcula-se. O(1).', 2000);
      range(4).forEach((index) => {
        film.tone(index === 3 ? 'low' : 'high', nodes[index]);
        film.shot(index < 3 ? `Na lista tens de seguir o next: ${index}…` : 'Só agora chegaste ao 3.', 900);
      });
      film.shot('Na lista percorres até n nós: O(n).', 2200);
    },
  },
  'lst-02': {
    height: 215,
    draw(film) {
      const nodes = chain(film, 'l', [1, 2, 3], { y: 40, left: 130, step: 110 });
      film.text('head', 130, 85, 'head', { tone: 'pivot' });
      film.shot('fun(head) começa no primeiro nó.');
      film.text('code', 240, 130, 'fun(head.next)  e só depois  print(head.data)', { size: 18 });
      film.shot('Repara na ordem das duas linhas.');
      film.answer();
      film.drop('code');
      range(3).forEach((index) => {
        film.put('head', { x: 130 + index * 110 });
        film.tone('high', nodes[index]);
        film.box(`c${index}`, 90, 190 - index * 32, `fun(${index + 1})`, { w: 100, h: 27, size: 17 });
        film.shot(`fun(${index + 1}) chama logo o seguinte. O print fica à espera.`, 1200);
      });
      film.drop('head');
      film.text('out', 210, 190, 'Imprime:', { anchor: 'start' });
      [3, 2, 1].forEach((value, index) => {
        film.drop(`c${value - 1}`);
        film.tone('low', nodes[value - 1]);
        film.box(`o${index}`, 330 + index * 48, 190, value, { tone: 'low' });
        film.shot(`fun(${value}) acaba e imprime ${value}.`, 1100);
      });
      film.shot('Os prints acontecem no regresso: a lista sai ao contrário.', 2200);
    },
  },
  'lst-03': {
    height: 165,
    draw(film) {
      const ids = film.row('a', [8, 3, 6, 1, 9, 4], { y: 80, w: 52, index: 0 });
      film.shot('Um array em que a ordem não interessa.');
      film.tone('high', ids[1]);
      film.text('i', film.items.get(ids[1]).x, 35, 'i', { tone: 'high', size: 26 });
      film.shot('Queres apagar o 3, em O(1).');
      film.answer();
      film.tone('low', ids[5]);
      film.shot('O último pode ocupar o lugar dele.', 1300);
      film.swap(ids[1], ids[5]);
      film.shot('Troca A[1] com o último.', 1300);
      film.drop(ids[1]);
      film.shot('pop() tira o do fim. Ninguém teve de se deslocar: O(1).', 2400);
    },
  },
  'bst-01': walkBst(PRE, 'Vão formar uma árvore. Como a percorres em pré-ordem?', 'Pré-ordem: raiz, esquerda, direita.'),
  'bst-02': walkBst(POST, 'Vão formar uma árvore. Como a percorres em pós-ordem?', 'Pós-ordem: esquerda, direita, raiz.'),
  'bst-03': {
    height: 270,
    draw(film) {
      growBst(film, 'Depois de inserir todas, apagas o 30.');
      film.tone('high', 'n30');
      film.shot('O 30 tem dois filhos: não pode simplesmente sair.', 1500);
      film.tone('pivot', 'n40');
      film.shot('Vai à subárvore direita…', 1200);
      film.tone('base', 'n40');
      film.tone('low', 'n35');
      film.shot('…e desce sempre pela esquerda. O menor de lá é o 35.', 1600);
      const { x, y } = film.items.get('n30');
      film.drop('n30', 'n30^', 'n35^', 'n20^', 'n40^');
      film.put('n35', { x, y });
      film.link('p', 'n50', 'n35', { arrow: false });
      film.link('q', 'n35', 'n20', { arrow: false });
      film.link('s', 'n35', 'n40', { arrow: false });
      film.shot('O 35 sobe para o lugar do 30: é maior que o 20 e menor que o 40.', 2400);
      return 0;
    },
  },
  'avl-01': {
    height: 235,
    draw(film) {
      const keys = [30, 10, 20];
      const ids = film.row('k', keys, { y: 30 });
      film.shot('As chaves entram por esta ordem.');
      film.tone('pivot', ids[0]);
      film.shot('Quando é que a árvore se desequilibra?');
      film.answer();
      let tree = null;
      let names = [];
      keys.forEach((key, index) => {
        film.drop(ids[index]);
        ({ tree, names } = insertAvl(film, tree, key, { y: 85, dy: 58 }));
      });
      film.shot(`Rotação ${names[0]}. Fica 20 com os filhos 10 e 30.`, 2400);
      return names[0];
    },
  },
  'avl-02': {
    height: 290,
    draw(film) {
      const keys = [10, 20, 30, 40, 50, 25];
      const ids = film.row('k', keys, { y: 30, w: 46 });
      film.shot('Seis chaves a caminho de uma AVL vazia.');
      film.tone('pivot', ids[0]);
      film.shot('Cada rotação pode mudar a raiz.');
      film.answer();
      let tree = null;
      keys.forEach((key, index) => {
        film.drop(ids[index]);
        ({ tree } = insertAvl(film, tree, key, { y: 85, dy: 54 }));
      });
      film.tone('base', keys.map((key) => `n${key}`));
      film.tone('pivot', `n${tree.key}`);
      film.shot(`A raiz no fim é o ${tree.key}.`, 2400);
      return String(tree.key);
    },
  },
  'avl-03': {
    height: 250,
    draw(film) {
      const factors = (root) => {
        const visit = (node) => {
          if (!node) return;
          const factor = balance(node);
          film.put(`n${node.key}`, {
            sub: `${factor > 0 ? '+' : ''}${factor}`.replace('-', '−'), tone: Math.abs(factor) > 1 ? 'high' : 'low',
          });
          visit(node.left);
          visit(node.right);
        };
        visit(root);
      };
      let root = [50, 30, 70, 20].reduce(insert, null);
      film.tree(root, { y: 40, dy: 66, extra: () => ({ sub: '?' }) });
      film.shot('Fator de equilíbrio: altura à esquerda menos altura à direita.', 1800);
      film.tone('pivot', 'n50');
      film.shot('Que fatores são permitidos numa AVL?');
      film.answer();
      factors(root);
      film.shot('Aqui há fatores 0 e +1. Está tudo bem.', 1900);
      root = [70, 90].reduce(insert, [50, 30].reduce(insert, null));
      film.drop('n20', 'n20^');
      film.tree(root, { y: 40, dy: 66 });
      factors(root);
      film.shot('Aqui o 50 e o 70 têm −1. Também serve.', 1900);
      root = [50, 30, 70, 90, 95].reduce(insert, null);
      film.tree(root, { y: 30, dy: 52 });
      factors(root);
      film.shot('Com −2 já não serve: o 70 tem de rodar.', 2000);
      root = [50, 30, 90, 70, 95].reduce(insert, null);
      film.tree(root, { y: 40, dy: 66 });
      factors(root);
      film.shot('Depois da rotação, voltam a ser só −1, 0 e 1.', 2400);
    },
  },
  'heap-01': buildHeap([4, 1, 3, 2, 16, 9, 10, 14, 8, 7], (a, b) => a > b, 'Cada pai tem de ser maior que os filhos.'),
  'heap-02': buildHeap([9, 4, 7, 1, 8, 2], (a, b) => a < b, 'Cada pai tem de ser menor que os filhos.'),
  'heap-03': {
    height: 290,
    draw(film) {
      const values = [12, 8, 10, 5, 1, 3];
      const view = heapView(film, values);
      film.shot('Um max-heap: o maior está na raiz.');
      film.tone('pivot', view.cells[0], view.nodes[0]);
      film.shot('O Extract-Max tira o 12. Quem ocupa o lugar?');
      film.answer();
      [view.cells, view.nodes].forEach((ids) => {
        film.swap(ids[0], ids[5]);
        const [first] = ids;
        ids[0] = ids.pop();
        film.drop(first);
      });
      film.drop('h5^');
      const last = values.pop();
      values[0] = last;
      view.nodes.forEach((id, index) => {
        if (index) film.link(`h${index}^`, view.nodes[Math.floor((index - 1) / 2)], id, { arrow: false });
      });
      film.shot('O último, o 3, sobe para a raiz.', 1500);
      heapify(film, view, values, 0, (a, b) => a > b, 1200);
      film.shot(`[${values.join(', ')}]`, 2200);
      return values;
    },
  },
  'heap-04': {
    height: 290,
    draw(film) {
      const { cells, nodes } = heapView(film, [16, 14, 10, 8, 7, 9, 3], 1);
      film.shot('Os índices começam em 1.');
      film.tone('pivot', cells[1], nodes[1]);
      film.shot('Este é o nó i = 2. Em que índices estão os filhos dele?');
      film.answer();
      [1, 2, 3].forEach((i) => {
        film.tone('base', cells, nodes);
        film.tone('pivot', cells[i - 1], nodes[i - 1]);
        film.tone('low', cells[2 * i - 1], nodes[2 * i - 1]);
        film.tone('high', cells[2 * i], nodes[2 * i]);
        film.shot(`i = ${i}: os filhos estão em 2i = ${2 * i} e 2i + 1 = ${2 * i + 1}.`, 2000);
      });
    },
  },
  'pf-01': {
    height: 230,
    draw(film) {
      const tokens = ['5', '1', '2', '+', '4', '*', '+', '3', '-'];
      const nice = { '*': '×', '-': '−' };
      const ids = film.row('t', tokens.map((token) => nice[token] || token), { y: 35 });
      film.shot('Lê-se da esquerda para a direita.');
      film.box('floor', 240, 218, '', { w: 90, h: 8, tone: 'pivot' });
      film.text('name', 330, 200, 'pilha', { tone: 'pivot' });
      film.shot('A pilha começa vazia. O que lhe acontece em cada símbolo?');
      film.answer();
      const stack = [];
      const spot = (index) => ({ x: 240, y: 190 - index * 45 });
      const operate = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b };
      tokens.forEach((token, index) => {
        const id = ids[index];
        if (!operate[token]) {
          film.put(id, { ...spot(stack.length), tone: 'low' });
          stack.push({ id, value: Number(token) });
          film.shot(`push ${token}`, 900);
          return;
        }
        const b = stack.pop();
        const a = stack.pop();
        film.tone('high', id);
        film.put(a.id, { x: 90, y: 130, tone: 'high' });
        film.put(id, { x: 135, y: 130 });
        film.put(b.id, { x: 180, y: 130, tone: 'high' });
        film.shot(`Tira os dois do topo: ${a.value} ${nice[token] || token} ${b.value}`, 1300);
        const value = operate[token](a.value, b.value);
        film.drop(id, b.id);
        film.put(a.id, { ...spot(stack.length), text: String(value), tone: 'low' });
        stack.push({ id: a.id, value });
        film.shot(`push ${value}`, 900);
      });
      film.shot(`Sobra um valor na pilha: ${stack[0].value}.`, 2200);
      return stack[0].value;
    },
  },
  'pf-02': {
    height: 240,
    draw(film) {
      const moves = [1, 2, 'pop', 3, 4, 'pop', 5];
      const ids = film.row('o', moves.map((move) => (move === 'pop' ? 'pop' : `push ${move}`)), {
        y: 25, w: 62, gap: 4, size: 16,
      });
      film.shot('Sete operações, por esta ordem.');
      film.box('floor', 240, 228, '', { w: 90, h: 8, tone: 'pivot' });
      film.shot('A pilha começa vazia.');
      film.answer();
      const stack = [];
      moves.forEach((move, index) => {
        film.tone('dim', ids.slice(0, index));
        film.tone('pivot', ids[index]);
        if (move === 'pop') {
          const gone = stack.pop();
          film.put(`v${gone}`, { x: 360, tone: 'high' });
          film.shot(`pop: sai o ${gone}, o último a entrar.`, 1200);
          film.drop(`v${gone}`);
        } else {
          film.box(`v${move}`, 240, 200 - stack.length * 45, move, { w: 70, tone: 'low' });
          stack.push(move);
          film.shot(`push ${move}`, 1000);
        }
      });
      film.shot(`Do fundo para o topo: ${stack.join(', ')}.`, 2200);
      return stack;
    },
  },
  'pf-03': {
    height: 230,
    draw(film) {
      const word = [...'RADAR'];
      const ids = film.row('w', word, { y: 30 });
      film.shot('Lê-se igual de trás para a frente?');
      film.text('nq', 20, 100, 'Fila', { anchor: 'start' });
      film.text('ns', 20, 180, 'Pilha', { anchor: 'start' });
      word.forEach((letter, index) => {
        film.box(`q${index}`, 150 + index * 50, 100, letter);
        film.box(`s${index}`, 150 + index * 50, 180, letter);
        film.tone('dim', ids[index]);
        film.shot('Cada letra entra na fila e na pilha.', 600);
      });
      film.answer();
      word.forEach((letter, index) => {
        const top = word.length - 1 - index;
        film.put(`q${index}`, { x: 420, y: 100, tone: 'low' });
        film.put(`s${top}`, { x: 420, y: 180, tone: 'low' });
        film.shot(`dequeue() dá a letra ${index + 1}, pop() dá a ${top + 1}: ${letter} = ${word[top]}`, 1300);
        film.drop(`q${index}`, `s${top}`);
      });
      film.text('ok', 240, 140, 'palíndromo', { tone: 'low', size: 28 });
      film.shot('A fila dá a palavra pela ordem, a pilha ao contrário. Todas iguais: é palíndromo.', 2400);
    },
  },
  'hash-01': {
    height: 210,
    draw(film) {
      const keys = [15, 11, 27, 8, 12, 4, 19];
      const ids = film.row('k', keys, { y: 35, w: 46 });
      table(film, 7, 140, 56);
      film.shot('Sete chaves para uma tabela de tamanho 7.');
      film.tone('pivot', ids[0]);
      film.text('h', 240, 88, 'h(k) = k mod 7');
      film.shot('E quando a posição já está ocupada?');
      film.answer();
      const slots = range(7, () => null);
      const x = (slot) => film.items.get(`t${slot}`).x;
      keys.forEach((key, index) => {
        let slot = key % 7;
        film.put('h', { text: `${key} mod 7 = ${slot}` });
        film.put(ids[index], {
          x: x(slot), y: 88, tone: 'pivot', w: 46,
        });
        film.drop('h');
        film.text('h', x(slot) > 240 ? 110 : 370, 88, `${key} mod 7 = ${slot}`);
        while (slots[slot] !== null) {
          film.shot(`A posição ${slot} já tem o ${slots[slot]}. Colisão.`, 1000);
          slot = (slot + 1) % 7;
          film.put(ids[index], { x: x(slot), tone: 'high' });
          film.put('h', { x: x(slot) > 240 ? 110 : 370 });
        }
        film.shot(`A posição ${slot} está livre.`, 800);
        slots[slot] = key;
        film.put(ids[index], { y: 140, tone: 'low' });
        film.shot(`O ${key} fica na posição ${slot}.`, 700);
      });
      film.drop('h');
      film.shot(`[${slots.join(', ')}]`, 2400);
      return slots;
    },
  },
  'hash-02': {
    height: 200,
    draw(film) {
      table(film, 7, 120, 56);
      const x = (slot) => film.items.get(`t${slot}`).x;
      film.box('a', x(1), 120, 15, { w: 56, tone: 'low' });
      film.box('b', x(2), 120, 8, { w: 56, tone: 'low' });
      film.text('h', 240, 25, 'h(k) = k mod 7');
      film.shot('15 e 8 dão ambos 1. O 8 foi parar à posição seguinte.', 1900);
      film.put('a', { y: 65, tone: 'high' });
      film.shot('Agora removes o 15. O que fica na posição 1?', 1900);
      film.answer();
      film.drop('a');
      film.text('p', x(1), 65, '8?', { tone: 'pivot', size: 24 });
      film.shot('Se ficar vazia, a procura do 8 começa em 1…', 1400);
      film.tone('high', 't1');
      film.shot('…vê um vazio e desiste. O 8 está lá, mas ninguém o encontra.', 2000);
      film.box('d', x(1), 120, 'DEL', { w: 56, tone: 'dim' });
      film.shot('Com a marca DELETED, a procura sabe que tem de continuar.', 1700);
      film.put('p', { x: x(2) });
      film.tone('pivot', 'b');
      film.shot('Segue para a posição 2 e encontra o 8.', 2200);
    },
  },
  'hash-03': {
    height: 260,
    draw(film) {
      const lists = [[21], [15, 8], [], [10, 3, 17], [4, 11]];
      lists.forEach((list, slot) => {
        film.box(`t${slot}`, 60, 30 + slot * 48, slot, { tone: 'ghost' });
        list.forEach((key, index) => {
          film.box(`k${key}`, 150 + index * 85, 30 + slot * 48, key, { w: 46 });
          film.link(`k${key}^`, index ? `k${list[index - 1]}` : `t${slot}`, `k${key}`);
        });
      });
      film.shot('Encadeamento: cada posição tem uma lista.');
      film.text('n', 450, 25, 'm = 5, n = 8', { anchor: 'end' });
      film.shot('n chaves espalhadas por m posições.');
      film.answer();
      film.tone('low', 't3');
      film.shot('Calcular h(k) dá logo a posição: 1 passo.', 1400);
      [10, 3, 17].forEach((key) => {
        film.tone('pivot', `k${key}`);
        film.shot('Depois percorres a lista dessa posição.', 800);
      });
      film.put('n', { text: 'α = 8/5 = 1,6' });
      film.shot('Em média, cada lista tem α = n/m chaves. Total: Θ(1 + α).', 2400);
    },
  },
  'java-01': {
    height: 260,
    draw(film) {
      const keys = [40, 10, 60, 25, 50];
      const ids = film.row('k', keys, { y: 35, w: 48 });
      film.shot('As chaves chegam sem ordem nenhuma.');
      film.box('q', 240, 140, '?', {
        w: 260, h: 90, tone: 'ghost', size: 40,
      });
      film.shot('Que estrutura as mantém ordenadas?');
      film.answer();
      film.drop('q');
      [4, 0, 2, 3, 1].forEach((slot, index) => film.put(ids[index], { x: 100 + slot * 70, y: 120, tone: 'high' }));
      film.text('name', 240, 65, 'HashMap', { tone: 'high', size: 24 });
      film.shot('Num HashMap, o sítio depende do hash. Percorrê-lo não dá ordem.', 2200);
      film.drop(ids);
      film.put('name', { text: 'TreeMap', tone: 'low', y: 25 });
      film.tree(keys.reduce(insert, null), { y: 70, dy: 56 });
      film.shot('Um TreeMap guarda as chaves numa árvore equilibrada: O(log n).', 2000);
      [...keys].sort((a, b) => a - b).forEach((key, index) => {
        film.tone('low', `n${key}`);
        film.box(`o${index}`, 120 + index * 60, 235, key, { w: 48, h: 34, tone: 'low' });
        film.shot('Percorrida em ordem, dá as chaves ordenadas.', 700);
      });
      film.shot('TreeMap: ordenado, com operações O(log n).', 2200);
    },
  },
};
