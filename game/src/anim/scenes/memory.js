const range = (size, make = (index) => index) => Array.from({ length: size }, (_, index) => make(index));

const MATRIX = [[0, 3, 0, 0], [0, 0, 0, 0], [5, 0, 0, 2], [0, 0, 7, 0]];
const paint = (value) => (value ? 'pivot' : 'dim');

/** Percorre a matriz por linhas e enche V, C e R. */
function csr(film, question, watch) {
  film.grid('m', MATRIX, { x: 100, y: 40, tone: paint });
  film.shot('Só alguns valores não são zero.');
  const arrays = { V: 40, C: 90, R: 140 };
  Object.entries(arrays).forEach(([name, y]) => film.text(name, 210, y, name, { tone: name === watch ? 'pivot' : 'base', size: 24 }));
  film.shot(question, 1800);
  film.answer();
  const out = { V: [], C: [], R: [] };
  const push = (name, value) => {
    out[name].push(value);
    film.box(`${name}${out[name].length - 1}`, 252 + (out[name].length - 1) * 44, arrays[name], value, { tone: name === watch ? 'low' : 'base' });
  };
  MATRIX.forEach((row, i) => {
    push('R', out.V.length);
    film.tone('wait', row.map((_, j) => `m${i},${j}`));
    film.tone('pivot', row.map((value, j) => value && `m${i},${j}`).filter(Boolean));
    film.shot(`Linha ${i}: antes dela há ${out.V.length} ${out.V.length === 1 ? 'valor' : 'valores'}. R[${i}] = ${out.V.length}.`, 1500);
    row.forEach((value, j) => {
      if (!value) return;
      push('V', value);
      push('C', j);
      film.tone('low', `m${i},${j}`);
      film.shot(`O ${value} está na coluna ${j}.`, 1100);
    });
    film.tone('dim', row.map((value, j) => !value && `m${i},${j}`).filter(Boolean));
  });
  push('R', out.V.length);
  film.shot(`R acaba com o total: ${out.V.length}.`, 1500);
  return out;
}

/** Junta sempre os dois pesos menores. Devolve { root, steps }. */
function huffman(counts) {
  let forest = Object.entries(counts).map(([label, weight]) => ({ key: label, label: `${label} ${weight}`, weight }));
  const steps = [];
  while (forest.length > 1) {
    // Em empate junta primeiro as folhas mais recentes, para a árvore ficar como nas aulas.
    forest = [...forest].sort((a, b) => a.weight - b.weight || a.key.length - b.key.length);
    const [a, b, ...rest] = forest;
    const joined = {
      key: `${b.key}${a.key}`, label: a.weight + b.weight, weight: a.weight + b.weight, left: b, right: a,
    };
    steps.push({ a, b, joined });
    forest = [joined, ...rest];
  }
  return { root: forest[0], steps };
}
const codes = (node, code = '') => (node.left
  ? { ...codes(node.left, `${code}0`), ...codes(node.right, `${code}1`) } : { [node.key]: code });

function growHuffman(film, counts, y = 105) {
  const { root, steps } = huffman(counts);
  steps.forEach(({ a, b, joined }) => {
    film.drop([...film.items.keys()].filter((id) => id.startsWith('n')));
    film.tree(joined, { y, dy: 50, r: 21 });
    film.tone('pivot', `n${joined.key}`);
    film.shot(`Junta os dois mais raros: ${a.weight} + ${b.weight} = ${joined.weight}.`, 1500);
    film.tone('base', `n${joined.key}`);
  });
  const bits = codes(root);
  const mark = (node) => {
    if (!node.left) return;
    film.put(`n${node.left.key}^`, { text: '0' });
    film.put(`n${node.right.key}^`, { text: '1' });
    mark(node.left);
    mark(node.right);
  };
  mark(root);
  film.tone('low', Object.keys(bits).map((name) => `n${name}`));
  film.shot('0 para a esquerda, 1 para a direita. O código é o caminho até à folha.', 2000);
  return bits;
}

/** Imagem de 6 × 5 pixels, com quatro tons. */
const PICTURE = ['bbbppb', 'bbpppb', 'blllhb', 'llhhhl', 'llhhll'];
const PIXEL = {
  b: 'base', p: 'pivot', l: 'low', h: 'high',
};
const picture = (film, prefix, x, rows) => film.grid(prefix, rows.map((row) => [...row].map(() => '')), {
  x, y: 50, w: 22, tone: (_, i, j) => PIXEL[rows[i][j]],
});

export default {
  'esp-01': {
    height: 185,
    draw(film) {
      const { R } = csr(film, 'R diz quantos não-nulos há antes de cada linha.', 'R');
      film.shot(`R = [${R.join(', ')}]. O valor repete-se porque a linha 1 é toda nula.`, 2400);
      return R;
    },
  },
  'esp-02': {
    height: 185,
    draw(film) {
      const { C } = csr(film, 'C guarda a coluna de cada valor não-nulo.', 'C');
      film.shot(`C = [${C.join(', ')}].`, 2400);
      return C;
    },
  },
  'esp-03': {
    height: 255,
    draw(film) {
      const one = [[0, 0, 0, 0, 1], [2, 0, 3, 0, 0], [0, 0, 0, 1, 0], [0, 4, 4, 0, 0]];
      const two = [[2, 0, 0, 0, 4], [3, 0, 0, 0, 0], [0, 0, 1, 5, 0], [0, 0, 0, 2, 0]];
      film.grid('a', one, { x: 115, y: 45, tone: paint });
      film.text('plus', 240, 100, '+', { size: 34 });
      film.grid('b', two, { x: 365, y: 45, tone: paint });
      film.shot('M1 e M2 têm o mesmo tamanho.');
      film.text('v', 20, 225, 'V', { size: 24, tone: 'pivot' });
      film.shot('Que valores guarda V?', 1700);
      film.answer();
      const out = [];
      one.forEach((row, i) => {
        row.forEach((value, j) => {
          const sum = value + two[i][j];
          if (!sum) return;
          out.push(sum);
          film.tone('low', `a${i},${j}`, `b${i},${j}`);
          film.box(`v${out.length - 1}`, 62 + (out.length - 1) * 47, 225, sum, { tone: 'low' });
          film.shot(`Linha ${i}, coluna ${j}: ${value} + ${two[i][j]} = ${sum}.`, 1000);
        });
      });
      film.shot(`V = [${out.join(', ')}].`, 2400);
      return out;
    },
  },
  'esp-04': {
    height: 225,
    draw(film) {
      const V = [3, 5, 2, 7];
      const R = [0, 1, 1, 3, 4];
      film.grid('m', MATRIX, { x: 100, y: 40, tone: paint });
      film.text('nv', 215, 45, 'V', { size: 24 });
      film.text('nr', 215, 150, 'R', { size: 24 });
      const cells = film.row('v', V, { x: 335, y: 45, index: 0 });
      const starts = film.row('r', R, { x: 355, y: 150, index: 0 });
      film.shot('A matriz e dois dos arrays da CSR.');
      film.tone('low', 'm2,0', 'm2,3');
      film.shot('Os valores da linha 2 são 5 e 2. Como os encontras em V?', 2000);
      film.answer();
      film.tone('pivot', starts[2]);
      film.link('from', starts[2], cells[1], { tone: 'pivot' });
      film.shot('R[2] = 1: a linha 2 começa em V[1].', 1900);
      film.tone('high', starts[3]);
      film.link('to', starts[3], cells[3], { tone: 'high' });
      film.shot('R[3] = 3: a linha 3 começa em V[3], por isso a 2 acaba antes.', 2200);
      film.tone('low', cells[1], cells[2]);
      film.shot('Linha 2 = V[1:3]. Em geral, V[R[i]:R[i+1]].', 2400);
    },
  },
  'esp-05': {
    height: 215,
    draw(film) {
      film.grid('m', MATRIX, { x: 100, y: 40, tone: paint });
      film.shot('m = 4 linhas, n = 4 colunas, p = 4 não-nulos.', 1700);
      film.text('q', 340, 95, '?', { size: 60, tone: 'pivot' });
      film.shot('Quantas posições precisa a CSR?');
      film.answer();
      film.drop('q');
      [['V', [3, 5, 2, 7], 'p posições'], ['C', [1, 0, 3, 2], 'mais p posições'], ['R', [0, 1, 1, 3, 4], 'mais m + 1 posições']].forEach(([name, values, text], row) => {
        film.text(name, 212, 40 + row * 52, name, { size: 24 });
        values.forEach((value, index) => film.box(`${name}${index}`, 252 + index * 44, 40 + row * 52, value, { tone: row === 2 ? 'high' : 'low' }));
        film.shot(`${name}: ${text}.`, 1500);
      });
      film.shot('2p + m + 1, ou seja O(p + m). O número de colunas não entra.', 2400);
    },
  },
  'esp-06': {
    height: 215,
    draw(film) {
      film.grid('m', MATRIX, { x: 120, y: 45, tone: () => 'base' });
      film.shot('Uma matriz 4 × 4.');
      film.shot('Que parte dela é zero?');
      film.answer();
      let zeros = 0;
      MATRIX.forEach((row, i) => {
        row.forEach((value, j) => {
          if (!value) zeros += 1;
          film.tone(value ? 'pivot' : 'low', `m${i},${j}`);
        });
        film.text('n', 350, 80, `${zeros} zeros`, { size: 28, tone: 'low' });
        film.shot(`Linha ${i}: já são ${zeros}.`, 1000);
      });
      film.text('p', 350, 125, `${zeros} / 16 = ${(zeros / 16) * 100}%`, { size: 24, tone: 'pivot' });
      film.shot('Esparsidade: zeros a dividir pelo total.', 2200);
      return `${(zeros / 16) * 100}%`;
    },
  },
  'compr-01': {
    height: 170,
    draw(film) {
      const word = [...'AAAABBBCCD'];
      const ids = film.row('w', word, { y: 50, w: 40, gap: 4 });
      film.shot('Há letras iguais seguidas.');
      film.shot('O RLE guarda cada letra e quantas vezes se repete.');
      film.answer();
      const counts = [];
      let start = 0;
      while (start < word.length) {
        let end = start;
        while (word[end] === word[start]) end += 1;
        const size = end - start;
        const middle = (film.items.get(ids[start]).x + film.items.get(ids[end - 1]).x) / 2;
        const at = 90 + counts.length * 100;
        counts.push(size);
        film.tone(counts.length % 2 ? 'low' : 'high', ids.slice(start, end));
        film.box(`c${start}`, middle, 95, size, { w: 34, h: 28, tone: 'pivot' });
        film.shot(`${word[start]} aparece ${size === 1 ? '1 vez' : `${size} vezes`}.`, 900);
        film.put(`c${start}`, {
          x: at, y: 135, w: 74, h: 38, text: `(${word[start]}, ${size})`,
        });
        film.shot(`Guarda (${word[start]}, ${size}).`, 900);
        start = end;
      }
      film.shot(`Contagens: ${counts.join(', ')}.`, 2200);
      return counts;
    },
  },
  'compr-02': {
    height: 282,
    draw(film) {
      const word = [...'CATARATA'];
      film.row('w', word, { y: 35 });
      film.shot('Oito letras, mas umas repetem-se mais.');
      film.tone('pivot', word.map((letter, index) => letter === 'A' && `w${index}`).filter(Boolean));
      film.shot('O A aparece quatro vezes.', 1700);
      film.answer();
      const counts = {};
      word.forEach((letter) => { counts[letter] = (counts[letter] || 0) + 1; });
      const bits = growHuffman(film, counts);
      let total = 0;
      word.forEach((letter, index) => {
        total += bits[letter].length;
        film.put(`w${index}`, { tone: 'low', sub: bits[letter] });
        film.shot(`${letter} ocupa ${bits[letter].length} ${bits[letter].length === 1 ? 'bit' : 'bits'}. Já vão ${total}.`, 750);
      });
      film.shot(`Total: ${total} bits.`, 2400);
      return total;
    },
  },
  'compr-03': {
    height: 282,
    draw(film) {
      const counts = {
        A: 6, B: 3, C: 2, D: 1,
      };
      Object.entries(counts).forEach(([name, count], index) => film.box(`f${name}`, 105 + index * 90, 35, `${name}: ${count}`, { w: 74 }));
      film.shot('Cada símbolo com a sua frequência.');
      film.shot('Quem fica com o código mais curto?', 1700);
      film.answer();
      const bits = growHuffman(film, counts);
      const sizes = Object.keys(counts).map((name) => bits[name].length);
      Object.keys(counts).forEach((name) => film.put(`f${name}`, { sub: bits[name], tone: 'low' }));
      film.shot(`Tamanhos: ${sizes.join(', ')}.`, 2400);
      return sizes;
    },
  },
  'compr-04': {
    height: 285,
    draw(film) {
      const { root } = huffman({ A: 4, T: 2, C: 1 });
      const bits = codes(root);
      const text = [...'CAT'];
      const stream = text.map((letter) => bits[letter]).join('');
      const ids = film.row('b', [...stream], { y: 35 });
      film.shot('Os bits chegam todos seguidos.');
      film.shot('Onde acaba um código e começa o seguinte?');
      film.answer();
      film.tree(root, { y: 95, dy: 56, r: 20 });
      const name = (node) => {
        if (!node.left) {
          film.put(`n${node.key}`, { text: node.key });
          return;
        }
        film.put(`n${node.key}`, { text: '' });
        film.put(`n${node.left.key}^`, { text: '0' });
        film.put(`n${node.right.key}^`, { text: '1' });
        name(node.left);
        name(node.right);
      };
      name(root);
      film.shot('Os símbolos estão só nas folhas da árvore.', 1700);
      let node = root;
      let read = '';
      [...stream].forEach((bit, index) => {
        film.tone('base', [...film.items.keys()].filter((id) => /^n[A-Z]+$/.test(id)));
        node = bit === '0' ? node.left : node.right;
        film.tone('pivot', ids[index], `n${node.key}`);
        if (node.left) {
          film.shot(`Lê ${bit}. Ainda não é uma folha, continua.`, 1200);
          return;
        }
        read += node.key;
        film.tone('low', ids[index], `n${node.key}`);
        film.text('out', 240, 262, read.split('').join(' '), { size: 28, tone: 'low' });
        film.shot(`Lê ${bit}. Chegou à folha ${node.key}: volta à raiz.`, 1500);
        node = root;
      });
      film.shot('Nenhum código é o início de outro, por isso a folha diz logo que acabou.', 2500);
    },
  },
  'compr-05': {
    height: 275,
    draw(film) {
      const word = [...'ABRACADABRA'];
      const ids = film.row('w', word, { y: 35, w: 38, gap: 4 });
      film.shot('Repara nas partes que se repetem.');
      film.text('d', 20, 95, 'Dicionário', { anchor: 'start', size: 18 });
      const dictionary = {};
      const entry = (text, tone) => {
        const at = Object.keys(dictionary).length;
        dictionary[text] = at + 1;
        film.box(`d${text}`, 48 + (at % 7) * 64, 130 + Math.floor(at / 7) * 42, `${text}=${at + 1}`, {
          w: 60, h: 34, tone, size: text.length > 2 ? 13 : 16,
        });
      };
      ['A', 'B', 'C', 'D', 'R'].forEach((letter) => entry(letter, 'base'));
      film.shot('O dicionário começa com as letras e vai crescendo.', 1700);
      film.answer();
      const out = [];
      let at = 0;
      while (at < word.length) {
        let end = at + 1;
        while (end < word.length && word.slice(at, end + 1).join('') in dictionary) end += 1;
        const found = word.slice(at, end).join('');
        out.push(dictionary[found]);
        film.tone('dim', ids.slice(0, at));
        film.tone('pivot', ids.slice(at, end), `d${found}`);
        film.box(`o${out.length - 1}`, 42 + (out.length - 1) * 50, 245, dictionary[found], { tone: 'low' });
        const fresh = word.slice(at, end + 1).join('');
        if (end < word.length) entry(fresh, 'high');
        film.shot(`O maior pedaço conhecido é ${found}: sai ${dictionary[found]}.${end < word.length ? ` Entra ${fresh} = ${dictionary[fresh]}.` : ''}`, 1600);
        film.tone('base', Object.keys(dictionary).map((text) => `d${text}`));
        at = end;
      }
      film.tone('dim', ids);
      film.shot(`Saída: ${out.join(', ')}.`, 2400);
      return out;
    },
  },
  'compr-06': {
    height: 185,
    draw(film) {
      film.box('a', 240, 45, '20 MB', { w: 400, h: 44 });
      film.shot('O ficheiro original.');
      film.box('b', 90, 115, '5 MB', { w: 100, h: 44, tone: 'low' });
      film.shot('Depois de comprimido.');
      film.answer();
      range(4).forEach((index) => film.box(`p${index}`, 90 + index * 100, 45, '5 MB', { w: 96, h: 44, tone: index ? 'pivot' : 'low' }));
      film.drop('a');
      film.shot('5 MB é 1/4 de 20 MB.', 1600);
      film.box('s', 290, 115, 'poupaste 15 MB', { w: 296, h: 44, tone: 'pivot' });
      film.text('r', 240, 163, '1 − 5/20 = 75%', { size: 24, tone: 'pivot' });
      film.shot('A poupança é a parte que desapareceu: 75%.', 2400);
      return `${(1 - 5 / 20) * 100}%`;
    },
  },
  'compr-07': {
    height: 200,
    draw(film) {
      picture(film, 'a', 100, PICTURE);
      film.text('ta', 100, 185, 'original', { size: 18 });
      film.shot('Comprimes uma imagem…');
      film.box('z', 240, 100, '…', {
        w: 56, h: 30, tone: 'pivot', size: 18,
      });
      film.box('q', 380, 95, '?', {
        w: 134, h: 112, tone: 'ghost', size: 40,
      });
      film.shot('…e voltas a abri-la. É igual à original?', 1700);
      film.answer();
      film.drop('q');
      film.put('z', { text: 'PNG' });
      picture(film, 'b', 380, PICTURE);
      film.text('tb', 380, 185, 'igual', { size: 18, tone: 'low' });
      film.shot('ZIP, PNG e FLAC não têm perdas: cada bit volta ao sítio.', 2100);
      film.put('z', { text: 'JPEG', tone: 'high' });
      picture(film, 'b', 380, ['bbbppp', 'bbpppb', 'lllhhb', 'lllhhh', 'llhhhl']);
      film.text('tb', 380, 185, 'parecida', { size: 18, tone: 'high' });
      film.shot('O JPEG deita fora detalhes que mal se veem, e já não os recupera.', 2600);
    },
  },
};
