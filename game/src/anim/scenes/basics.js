import {
  binarySearchSteps, countComparisons, mergeSteps, partitionSteps,
} from '../../engine/steps';

const range = (size, make = (index) => index) => Array.from({ length: size }, (_, index) => make(index));
const bar = (film, id, x, base, height, props) => film.box(id, x, base - height / 2, '', { w: 30, h: height, ...props });

/** Curva de uma função entre 0 e 1, dentro da caixa dos eixos. */
const plot = (film, id, make, props) => film.curve(id, range(41, (step) => {
  const t = step / 40;
  return [60 + t * 340, 200 - Math.min(1, make(t)) * 165];
}), props);
const axes = (film) => {
  film.curve('axis-x', [[60, 200], [430, 200]], { tone: 'dim' });
  film.curve('axis-y', [[60, 200], [60, 25]], { tone: 'dim' });
  film.text('axis-n', 445, 200, 'n', { size: 18 });
};

/** Níveis de uma recursão que divide um bloco: sizes[nível] = [tamanhos]. */
const levels = (film, prefix, sizes, {
  x, width, y = 44, total,
}) => sizes.map((row, level) => {
  const unit = width / total;
  let left = x - (row.reduce((sum, size) => sum + size, 0) * unit) / 2;
  return row.map((size, index) => {
    const w = size * unit;
    left += w;
    return film.box(`${prefix}${level},${index}`, left - w / 2, y + level * 40, size, {
      w: w - 4, h: 30, flat: true, size: 17,
    });
  });
});

const quickWorst = {
  height: 270,
  draw(film) {
    film.box('n', 240, 44, 'n = 8', { w: 220, h: 32 });
    film.shot('O partition divide n elementos em dois lados.');
    film.box('x', 240, 100, '?', { tone: 'pivot' });
    film.shot('Depende do sítio onde fica o pivô.');
    film.answer();
    film.drop('n', 'x');
    film.text('good', 115, 16, 'Pivô a meio', { size: 18 });
    film.text('bad', 365, 16, 'Pivô no extremo', { size: 18 });
    const good = [[8], [4, 3], [2, 1, 1, 1], [1]];
    const bad = range(6, (index) => [8 - index]);
    levels(film, 'g', good.slice(0, 1), { x: 115, width: 210, total: 8 });
    levels(film, 'b', bad.slice(0, 1), { x: 365, width: 210, total: 8 });
    film.shot('O mesmo array, com pivôs diferentes.');
    range(5).forEach((index) => {
      const count = index + 2;
      levels(film, 'g', good.slice(0, count), { x: 115, width: 210, total: 8 }).forEach((ids) => film.tone('low', ids));
      levels(film, 'b', bad.slice(0, count), { x: 365, width: 210, total: 8 }).forEach((ids) => film.tone('high', ids));
      film.shot(index < 2 ? 'À esquerda cada nível corta para metade. À direita só sai um elemento.' : 'À direita continua: n, n − 1, n − 2, n − 3…', 1000);
    });
    film.shot('Cerca de log n níveis de um lado, n níveis do outro. Cada um custa até n: no pior caso, O(n²).', 2600);
  },
};

const mergeLevels = (question) => ({
  height: 230,
  draw(film) {
    const array = [6, 2, 8, 4, 7, 1, 5, 3];
    const ids = film.row('m', array, { y: 40, w: 38 });
    film.shot('Um array de 8 elementos por ordenar.');
    ids.forEach((id, index) => film.put(id, { x: film.items.get(id).x + (index < 4 ? -14 : 14) }));
    film.shot(question);
    film.answer();
    const runs = [1, 2, 4, 8];
    let order = ids.map((id, index) => ({ id, value: array[index] }));
    runs.forEach((size, level) => {
      if (level) {
        order = range(8 / size).flatMap((part) => order.slice(part * size, (part + 1) * size)
          .sort((a, b) => a.value - b.value));
      }
      order.forEach(({ id }, index) => film.put(id, {
        x: 40 + index * 41 + Math.floor(index / size) * 12, y: 40 + level * 48, tone: level ? 'low' : 'base',
      }));
      if (level) film.text(`l${level}`, 462, 40 + level * 48, level, { size: 24, tone: 'pivot' });
      film.shot(level ? `Nível ${level}: partes de ${size}. As fusões tocam nos 8 elementos.` : 'Divididos até sobrar 1 em cada parte.', 1800);
    });
    film.shot('3 níveis, porque 2³ = 8. São log n níveis e cada um custa n: O(n log n).', 2600);
    return 3;
  },
});

export default {
  'comp-01': {
    height: 200,
    draw(film) {
      const values = [7, 4, 9, 6, 2, 8, 5, 3];
      const ids = film.row('a', values.map(() => '?'), { y: 90, w: 44 });
      film.shot('Os valores não estão por ordem.');
      film.tone('pivot', ids[0]);
      film.shot('Onde está o mínimo?');
      film.answer();
      let best = 0;
      film.text('count', 240, 170, '', { size: 22 });
      values.forEach((value, index) => {
        film.put(ids[index], { text: String(value), tone: 'high' });
        if (value < values[best] || !index) {
          film.tone('high', ids[best]);
          best = index;
        }
        film.tone('low', ids[best]);
        film.put('count', { text: `${index + 1} de 8 vistos` });
        film.shot(`O menor até agora é ${values[best]}.`, 750);
      });
      film.shot('O mínimo podia estar na última posição. É preciso ver todos: Θ(n).', 2400);
    },
  },
  'comp-02': {
    height: 230,
    draw(film) {
      const terms = [['12754n²', (n) => 12754 * n * n], ['4353n', (n) => 4353 * n], ['834 log n', (n) => 834 * Math.log2(n)], ['13536', () => 13536]];
      terms.forEach(([name], index) => film.text(`t${index}`, 20, 40 + index * 48, name, { anchor: 'start' }));
      film.shot('Uma soma de quatro termos.');
      const show = (n) => {
        const values = terms.map(([, make]) => make(n));
        const total = values.reduce((sum, value) => sum + value, 0);
        values.forEach((value, index) => {
          const w = Math.max(3, (value / total) * 270);
          film.box(`b${index}`, 150 + w / 2, 40 + index * 48, '', { w, h: 30, tone: index ? 'high' : 'low' });
        });
      };
      film.shot('Qual deles manda quando n cresce?');
      film.answer();
      [1, 4, 20, 1000].forEach((n) => {
        show(n);
        film.shot(`n = ${n}: a parte de cada termo no total.`, 1600);
      });
      film.put('t0', { text: 'n²', tone: 'low' });
      film.tone('dim', 't1', 't2', 't3');
      film.shot('Sobra o n². A constante 12754 também cai: O(n²).', 2400);
    },
  },
  'comp-03': {
    height: 225,
    draw(film) {
      axes(film);
      plot(film, 'f', (t) => 0.62 * t * t, { reveal: 0 });
      film.shot('f(n) = 3n² − 100n + 6');
      film.put('f', { reveal: 1 });
      film.text('fn', 425, 95, 'f(n)', { size: 18 });
      film.shot('Que funções ficam por cima e por baixo dela?');
      film.answer();
      film.drop('f', 'fn', 'axis-x', 'axis-y', 'axis-n');
      ['n', 'f(n) / n²', 'f(n) / n³'].forEach((name, index) => film.text(`h${index}`, 90 + index * 150, 30, name));
      [100, 1000, 10000, 100000].forEach((n, row) => {
        const value = 3 * n * n - 100 * n + 6;
        const number = (amount, digits) => amount.toFixed(digits).replace('.', ',');
        film.text(`r${row}`, 90, 75 + row * 36, n);
        film.text(`q${row}`, 240, 75 + row * 36, number(value / n ** 2, 3), { tone: 'low' });
        film.text(`c${row}`, 390, 75 + row * 36, number(value / n ** 3, 5), { tone: 'high' });
        film.shot('Divide f(n) por n² e por n³.', 1000);
      });
      film.shot('Com n² estabiliza em 3: Θ(n²). Com n³ cai para 0: n³ é só limite superior, por isso Θ(n³) é falso.', 2800);
    },
  },
  'comp-04': {
    height: 230,
    draw(film) {
      range(4, (index) => index + 1).forEach((n) => {
        const x = 75 + (n - 1) * 110;
        bar(film, `a${n}`, x - 17, 190, 2 ** n * 5);
        film.text(`n${n}`, x, 212, `n = ${n}`, { size: 17 });
      });
      film.shot('A altura das barras é 2ⁿ.');
      film.text('q', 240, 25, '2ⁿ⁺¹ cresce ao mesmo ritmo?');
      film.shot('Compara com 2ⁿ⁺¹.');
      film.answer();
      film.drop('q');
      range(4, (index) => index + 1).forEach((n) => {
        const x = 75 + (n - 1) * 110;
        bar(film, `b${n}`, x + 17, 190, 2 ** (n + 1) * 5, { tone: 'pivot' });
        film.text(`x${n}`, x + 17, 190 - 2 ** (n + 1) * 5 - 14, '×2', { tone: 'pivot', size: 18 });
        film.shot('A barra 2ⁿ⁺¹ é sempre o dobro.', 900);
      });
      film.shot('A razão é 2 para qualquer n. Uma constante não conta: 2ⁿ⁺¹ = Θ(2ⁿ).', 2400);
    },
  },
  'comp-05': {
    height: 220,
    draw(film) {
      film.box('s', 90, 110, '1 s', { w: 60, h: 60, tone: 'low' });
      film.text('sn', 90, 170, 'lado n');
      film.shot('n³ é um cubo de lado n. Demora 1 s.');
      film.box('big', 300, 105, '? s', { w: 130, h: 130, tone: 'ghost' });
      film.text('bn', 300, 195, 'lado 2n');
      film.shot('Agora o lado é o dobro.');
      film.answer();
      film.drop('big');
      range(8).forEach((index) => {
        const layer = Math.floor(index / 4);
        film.box(`c${index}`, 200 + layer * 150 + (index % 2) * 62, 65 + Math.floor((index % 4) / 2) * 62, `${index + 1} s`, { w: 58, h: 58, tone: layer ? 'pivot' : 'low' });
        film.put('bn', { x: 306, text: layer ? 'camada de trás e da frente' : 'camada de trás' });
        film.shot(`Cabem ${index + 1} cubos pequenos.`, 480);
      });
      film.shot('2 × 2 × 2 = 8 cubos: 8 s.', 2200);
      return '8 s';
    },
  },
  'comp-06': {
    height: 210,
    draw(film) {
      const array = [-5, -3, -1, 1, 2, 4];
      const ids = film.row('a', array.map((value) => String(value).replace('-', '−')), { y: 90, w: 54 });
      const at = (index) => film.items.get(ids[index]).x;
      const point = (i, k, j) => {
        film.text('i', at(i), 40, 'i', { tone: 'pivot', size: 26 });
        film.text('k', at(k), 145, 'k', { tone: 'low', size: 24 });
        film.text('j', at(j), 145, 'j', { tone: 'high', size: 24 });
      };
      film.shot('Um array ordenado.');
      point(0, 1, 5);
      film.shot('Três ponteiros: o i fica parado enquanto k e j andam.');
      film.answer();
      let steps = 0;
      for (let i = 0; i < array.length - 2; i += 1) {
        let k = i + 1;
        let j = array.length - 1;
        while (k < j) {
          point(i, k, j);
          steps += 1;
          film.text('count', 240, 190, `${steps} passos`);
          const sum = array[i] + array[k] + array[j];
          film.shot(`i = ${i}: a soma é ${String(sum).replace('-', '−')}, por isso ${sum < 0 ? 'o k avança' : 'o j recua'}.`, 620);
          if (sum < 0) k += 1;
          else j -= 1;
        }
      }
      film.shot('Para cada i, o k e o j atravessam o resto do array. n vezes até n: O(n²).', 2600);
    },
  },
  'rec-01': {
    height: 180,
    draw(film) {
      const array = [5, 7, 8, 10, 10, 12, 14, 17, 19, 20, 25, 29];
      const ids = film.row('a', array, {
        y: 85, w: 35, gap: 4, index: 0,
      });
      const at = (index) => film.items.get(ids[index]).x;
      film.shot('O array já está ordenado.');
      film.text('l', at(0), 45, 'l', { size: 24 });
      film.text('r', at(11), 45, 'r', { size: 24 });
      film.text('x', 240, 20, 'x = 20', { tone: 'pivot' });
      film.shot('Procura x = 20 entre l e r.');
      film.answer();
      const { steps } = binarySearchSteps(array, 20);
      const seen = [];
      steps.forEach(({ l, r, m }) => {
        film.put('l', { x: at(l) - (l === r ? 8 : 0) });
        film.put('r', { x: at(r) + (l === r ? 8 : 0) });
        ids.forEach((id, index) => film.tone(index < l || index > r ? 'dim' : 'base', id));
        film.tone('pivot', ids[m]);
        seen.push(array[m]);
        const next = array[m] < 20 ? 'segue para a direita' : 'segue para a esquerda';
        film.shot(`m = (${l} + ${r}) // 2 = ${m}. A[${m}] = ${array[m]}${array[m] === 20 ? ': encontrado.' : `, ${next}.`}`, 2000);
      });
      film.shot(`Visitados: ${seen.join(', ')}.`, 2200);
      return seen;
    },
  },
  'rec-02': {
    height: 240,
    draw(film) {
      const call = (n) => film.box(`f${n}`, 150, 210 - (3 - n) * 46, `fat(${n})`, { w: 130, h: 38 });
      call(3);
      film.shot('fat(3) precisa de fat(2).', 1000);
      call(2);
      film.shot('fat(2) precisa de fat(1).', 1000);
      call(1);
      film.shot('E quando é que isto para?', 1600);
      film.answer();
      call(0);
      film.tone('pivot', 'f0');
      film.text('base', 240, 72, 'caso base: devolve 1', { anchor: 'start', tone: 'pivot' });
      film.shot('fat(0) já não chama ninguém.', 1800);
      let value = 1;
      [1, 2, 3].forEach((n) => {
        film.drop(`f${n - 1}`, n === 1 ? 'base' : 'back');
        film.tone('low', `f${n}`);
        film.text('back', 240, 210 - (3 - n) * 46, `${n} × ${value} = ${value * n}`, { anchor: 'start', tone: 'low' });
        value *= n;
        film.shot('Caso recursivo: combina o que a chamada de cima devolveu.', 1500);
      });
      film.shot('Caso base para parar, caso recursivo para avançar e combinar.', 2200);
    },
  },
  'rec-03': {
    height: 235,
    draw(film) {
      const ids = film.row('e', [1, 2, 3, 4], { y: 34 });
      film.shot('Quatro elementos.');
      film.tone('low', ids[0], ids[2]);
      film.shot('Um subconjunto possível: {1, 3}.');
      film.tone('base', ids[0], ids[2]);
      film.tone('low', ids[1]);
      film.shot('Outro: {2}. Quantos há ao todo?');
      film.answer();
      film.drop(ids);
      range(5).forEach((level) => {
        const count = 2 ** level;
        range(count).forEach((index) => {
          const id = `t${level},${index}`;
          film.dot(id, ((index + 0.5) / count) * 440 + 20, 24 + level * 46, level ? '' : '', { r: level === 4 ? 11 : 13, tone: index % 2 ? 'high' : 'low' });
          if (level) film.link(`${id}^`, `t${level - 1},${Math.floor(index / 2)}`, id, { arrow: false });
        });
        film.shot(level ? `O ${level} entra (verde) ou fica de fora (laranja): ${count} casos.` : 'Começa sem decisões tomadas.', 1500);
      });
      film.shot('Cada elemento duplica os casos: 2⁴ = 16.', 2200);
      return 16;
    },
  },
  'cor-01': {
    height: 190,
    draw(film) {
      const values = [4, 2, 5, 1, 3];
      let order = values.map((value) => film.box(`v${value}`, 0, 80, value, { w: 50 }));
      const place = () => order.forEach((id, index) => film.put(id, { x: 128 + index * 56 }));
      place();
      film.shot('Um ciclo que ordena, elemento a elemento.');
      film.box('i', 128, 140, 'i', { w: 34, h: 28, tone: 'pivot' });
      film.shot('O i só avança, por isso o ciclo termina.');
      film.put('i', { x: 128 + 4 * 56 });
      film.shot('Mas como sabes que o resultado está certo?');
      film.answer();
      film.text('inv', 240, 25, 'Invariante: S[0..i] está ordenado');
      range(5).forEach((i) => {
        const done = order.slice(0, i + 1).sort((a, b) => a.localeCompare(b));
        order = [...done, ...order.slice(i + 1)];
        film.put('i', { x: 128 + i * 56 });
        place();
        film.tone('low', done);
        film.shot(i ? 'Era verdade antes desta volta, continua a ser depois.' : 'Um só elemento está sempre ordenado.', 1400);
      });
      film.shot('Quando o ciclo acaba, S[0..i] é o array todo. O invariante garante o resultado.', 2400);
    },
  },
  'cor-02': {
    height: 230,
    draw(film) {
      const spots = [0, 10, -15, 40, -80];
      const x = (spot) => 330 + spot * 3.2;
      spots.forEach((spot, index) => film.dot(`p${index}`, x(spot), 115, '', { r: 11, tone: index ? 'base' : 'pivot' }));
      film.text('home', x(0), 146, 'base', { size: 17, tone: 'pivot' });
      film.shot('Os pontos que o drone tem de visitar.');
      film.box('drone', x(0), 60, 'drone', { w: 64, h: 28, tone: 'pivot' });
      film.shot('Parte da base e vai sempre ao ponto mais próximo.');
      film.answer();
      const fly = (route, prefix, side, tone) => {
        let total = 0;
        route.slice(1).forEach((spot, index) => {
          const before = route[index];
          const leap = Math.abs(spots[spot] - spots[before]);
          total += leap;
          const right = spots[spot] > spots[before] ? 1 : -1;
          film.link(`${prefix}${index}`, `p${before}`, `p${spot}`, { bend: side * right * Math.min(38, 10 + leap * 0.3), tone });
          film.put('drone', { x: Math.min(446, Math.max(34, x(spots[spot]))) });
          film.shot(`${prefix === 'nn' ? 'Mais próximo' : 'Outra rota'}: ${total} m.`, 900);
        });
        return total;
      };
      const greedy = fly([0, 1, 2, 3, 4, 0], 'nn', -1, 'high');
      film.text('t1', 20, 20, `Mais próximo: ${greedy} m`, { anchor: 'start', tone: 'high' });
      const best = fly([0, 1, 3, 4, 2, 0], 'op', -1, 'low');
      film.tone('dim', range(5, (index) => `nn${index}`));
      film.text('t2', 460, 20, `Melhor: ${best} m`, { anchor: 'end', tone: 'low' });
      film.shot('O vizinho mais próximo é rápido a decidir, mas aqui faz uma rota pior. É uma heurística.', 2600);
    },
  },
  'ord-01': {
    height: 160,
    draw(film) {
      const array = [7, 2, 9, 4, 3, 8, 5];
      const ids = film.row('a', array, { y: 80, w: 48, index: 0 });
      film.shot('S = [7, 2, 9, 4, 3, 8, 5]');
      film.tone('pivot', ids[6]);
      film.shot('O pivô é o elemento mais à direita: 5.');
      film.answer();
      partitionSteps(array).moves.forEach(({ from, to }) => {
        const pivot = from === 6;
        film.shot(pivot ? 'O j chegou ao fim. O pivô troca com o primeiro dos maiores.' : `S[${from}] = ${array[from]} ≤ 5, por isso troca com S[${to}].`, 1300);
        if (from !== to) film.swap(ids[from], ids[to]);
        [ids[from], ids[to]] = [ids[to], ids[from]];
        [array[from], array[to]] = [array[to], array[from]];
        if (!pivot) film.tone('low', ids[to]);
        film.shot(`[${array.join(', ')}]`, 1100);
      });
      film.tone('high', ids.slice(4));
      film.shot('À esquerda do 5 está o que é ≤ 5, à direita o que é maior.', 2200);
      return array;
    },
  },
  'ord-02': quickWorst,
  'exp-part-1': quickWorst,
  'ord-03': {
    height: 215,
    draw(film) {
      const array = [2, 5, 3, 0, 2, 3, 0, 3];
      film.text('na', 30, 45, 'A');
      film.text('nc', 30, 140, 'C');
      const ids = film.row('a', array, { y: 45, x: 255 });
      film.shot('Os valores vão de 0 a 5.');
      const counts = film.row('c', range(6, () => 0), { y: 140, x: 255, index: 0 });
      film.shot('C tem uma posição para cada valor possível.');
      film.answer();
      const total = range(6, () => 0);
      array.forEach((value, index) => {
        total[value] += 1;
        film.tone('base', counts);
        film.tone('low', ids[index], counts[value]);
        film.put(counts[value], { text: String(total[value]) });
        film.shot(`Há mais um ${value}: C[${value}] = ${total[value]}.`, 650);
      });
      film.tone('dim', ids);
      film.tone('base', counts);
      film.shot(`Frequências: [${total.join(', ')}]. Agora somam-se da esquerda para a direita.`, 1700);
      range(5, (index) => index + 1).forEach((index) => {
        total[index] += total[index - 1];
        film.tone('base', counts);
        film.tone('pivot', counts[index], counts[index - 1]);
        film.put(counts[index], { text: String(total[index]) });
        film.shot(`C[${index}] = C[${index}] + C[${index - 1}] = ${total[index]}`, 1100);
      });
      film.tone('low', counts);
      film.shot(`C = [${total.join(', ')}]. Cada valor diz quantos elementos são ≤ a esse índice.`, 2400);
      return total;
    },
  },
  'ord-04': mergeLevels('Divide ao meio, ordena cada metade e junta. Quanto custa ao todo?'),
  'exp-merge-1': mergeLevels('Divide ao meio, ordena cada metade e junta. Quanto custa ao todo?'),
  'exp-merge-3': mergeLevels('Divide ao meio até sobrar 1. Quantos níveis de fusões são precisos?'),
  'exp-part-2': {
    height: 170,
    draw(film) {
      const array = [7, 2, 9, 4, 3, 8, 5];
      const ids = film.row('a', array, { y: 90, w: 48 });
      film.tone('pivot', ids[6]);
      film.shot('n = 7 elementos, com o pivô à direita.');
      const x = (index) => film.items.get(ids[index]).x;
      film.text('j', x(0), 42, 'j', { size: 26 });
      film.shot('O j percorre o array a testar S[j] ≤ x.');
      film.answer();
      range(6).forEach((j) => {
        film.put('j', { x: x(j) });
        film.tone(array[j] <= 5 ? 'low' : 'high', ids[j]);
        film.text('count', 240, 148, j ? `${j + 1} testes` : '1 teste');
        film.shot(`${array[j]} ≤ 5? ${array[j] <= 5 ? 'Sim, troca.' : 'Não, segue.'} De uma forma ou de outra, foi um teste.`, 1000);
      });
      film.shot('O pivô não se compara consigo próprio: n − 1 = 6 testes.', 2200);
    },
  },
  'exp-part-3': {
    height: 220,
    draw(film) {
      const array = partitionSteps([7, 2, 9, 4, 3, 8, 5]).result;
      const ids = film.row('a', array, { y: 60, w: 48, index: 0 });
      film.shot('O array depois do primeiro partition.');
      film.tone('pivot', ids[3]);
      film.shot('O pivô era o 5.');
      film.answer();
      film.tone('low', ids.slice(0, 3));
      film.shot('Os da esquerda são ≤ 5, mas 4 está antes do 3: não estão ordenados.', 2000);
      film.tone('high', ids.slice(4));
      film.shot('Os da direita são maiores, mas também estão por ordenar.', 1800);
      const sorted = [...array].sort((a, b) => a - b);
      film.row('s', sorted, { y: 165, w: 48 });
      film.tone('dim', sorted.map((_, index) => `s${index}`));
      film.tone('pivot', 's3');
      film.link('same', ids[3], 's3', { tone: 'pivot' });
      film.shot('No array ordenado, o 5 está na mesma posição. É o único que já não se mexe.', 2600);
    },
  },
  'exp-merge-2': {
    height: 200,
    draw(film) {
      const [left, right] = [[2, 6, 9], [1, 4, 7]];
      const ids = film.row('a', [...left, ...right], { y: 150, w: 48 });
      film.shot('Duas metades já ordenadas dentro do array.');
      film.tone('low', ids.slice(0, 3));
      film.tone('high', ids.slice(3));
      film.shot('Para as juntar, o merge precisa de as guardar em algum lado.');
      film.answer();
      const homes = ids.map((id) => film.items.get(id).x);
      ids.forEach((id, index) => {
        film.box(`h${index}`, homes[index], 150, '', { w: 48, tone: 'ghost' });
        film.put(id, { y: 55, x: homes[index] + (index < 3 ? -16 : 16) });
      });
      film.text('extra', 240, 18, 'memória extra: n posições', { tone: 'pivot' });
      film.shot('L e R são cópias fora do array: 3 + 3 = 6 posições.', 2000);
      const heads = { left: ids.slice(0, 3), right: ids.slice(3) };
      const { picks } = mergeSteps([...left, ...right]).at(-1);
      picks.forEach((side, slot) => {
        film.put(heads[side].shift(), { x: homes[slot], y: 150 });
        film.shot('A cabeça menor volta para o array.', 700);
      });
      [...heads.left, ...heads.right].forEach((id, index) => film.put(id, { x: homes[picks.length + index], y: 150 }));
      film.shot('Na última fusão, os n elementos passam pela cópia: O(n) de memória extra.', 2400);
    },
  },
  'exp-corrida-1': {
    height: 220,
    draw(film) {
      const array = [1, 2, 4, 3, 5, 6, 8, 7];
      const ids = array.map((value) => bar(film, `v${value}`, 0, 150, value * 15));
      const place = () => ids.forEach((id, index) => film.put(id, { x: 100 + index * 40 }));
      place();
      film.shot('Quase ordenado: só alguns vizinhos trocados.');
      film.tone('high', 'v3', 'v4', 'v7', 'v8');
      film.shot('Que algoritmo tira partido disto?');
      film.answer();
      film.tone('base', ids);
      const counts = countComparisons(array);
      for (let i = 1; i < 8; i += 1) {
        const value = (id) => Number(id.slice(1));
        film.tone('pivot', ids[i]);
        const moves = value(ids[i]) < value(ids[i - 1]);
        if (moves) {
          film.shot('Este está fora do sítio: recua uma casa.', 700);
          [ids[i], ids[i - 1]] = [ids[i - 1], ids[i]];
          place();
        }
        film.shot(moves ? 'E já encontrou o lugar.' : 'Já está no sítio: basta uma comparação.', 650);
        film.tone('low', ids.slice(0, i + 1));
      }
      film.text('r1', 240, 178, `Insertion: ${counts.insertion} comparações`, { tone: 'low' });
      film.text('r2', 240, 204, `Selection: ${counts.selection}. Quicksort: ${counts.quick}. Merge: ${counts.merge}.`, { size: 18 });
      film.shot('O insertion sort para mal encontra o lugar de cada elemento.', 2600);
    },
  },
  'exp-corrida-2': {
    height: 200,
    draw(film) {
      const array = [1, 2, 3, 4, 5, 6];
      const ids = film.row('a', array, { y: 70, w: 50 });
      film.shot('O array já está ordenado.');
      film.tone('pivot', ids[0]);
      film.shot('Quanto trabalho tem o selection sort?');
      film.answer();
      let count = 0;
      const parts = [];
      for (let i = 0; i < 5; i += 1) {
        film.tone('pivot', ids[i]);
        film.tone('high', ids.slice(i + 1));
        count += 5 - i;
        parts.push(5 - i);
        film.text('sum', 240, 150, `${parts.join(' + ')} = ${count}`, { size: 24 });
        film.shot(`Passagem ${i + 1}: compara com os ${5 - i} que faltam.`, 1200);
        film.tone('low', ids[i]);
      }
      film.tone('low', ids);
      film.shot(`${count} comparações para n = 6: n(n − 1)/2. Estar ordenado não ajuda.`, 2400);
    },
  },
  'exp-corrida-3': {
    height: 235,
    draw(film) {
      const names = ['Merge', 'Quick', 'Insertion', 'Selection'];
      names.forEach((name, index) => film.text(`n${index}`, 75 + index * 110, 215, name, { size: 18 }));
      film.shot('Quatro algoritmos, 32 elementos.');
      names.forEach((_, index) => film.text(`q${index}`, 75 + index * 110, 170, '?', { size: 34, tone: 'pivot' }));
      film.shot('E se calhar o pior array para cada um?');
      film.answer();
      const keys = ['merge', 'quick', 'insertion', 'selection'];
      const up = range(32, (index) => index + 1);
      const inputs = [up, [...up].reverse()];
      film.drop(keys.map((_, index) => `q${index}`));
      const worst = keys.map((key) => Math.max(...inputs.map((input) => countComparisons(input)[key])));
      // O pior caso do merge sort com 32 elementos: n log n − n + 1.
      worst[0] = 32 * 5 - 32 + 1;
      worst.forEach((count, index) => {
        const height = (count / 496) * 150;
        film.box(`b${index}`, 75 + index * 110, 195 - height / 2, '', { w: 60, h: height, tone: index ? 'high' : 'low' });
        film.text(`c${index}`, 75 + index * 110, 180 - height, count);
        film.shot(`${names[index]} sort, no pior caso: ${count} comparações.`.replace('Quick sort', 'Quicksort'), 1200);
      });
      film.shot('O merge sort divide sempre ao meio, por isso é o único que garante O(n log n).', 2400);
    },
  },
};
