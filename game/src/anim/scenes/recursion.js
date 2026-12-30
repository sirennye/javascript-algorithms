import { binarySearchSteps, hanoiCallStacks, hanoiSteps } from '../../engine/steps';

const range = (size, make = (index) => index) => Array.from({ length: size }, (_, index) => make(index));
const PEGS = { A: 90, B: 240, C: 390 };

/** Torre de n discos em A. Devolve uma função que faz um movimento (ou muda `count` discos juntos). */
function tower(film, discs, { base = 180, thick = 26, wide = 116 } = {}) {
  const pegs = { A: range(discs, (index) => discs - index), B: [], C: [] };
  film.curve('floor', [[20, base], [460, base]], { tone: 'dim' });
  Object.entries(PEGS).forEach(([name, x]) => {
    film.curve(`peg-${name}`, [[x, base], [x, base - discs * thick - 16]], { tone: 'dim' });
    film.text(`name-${name}`, x, base + 20, name, { size: 18 });
  });
  const place = () => Object.entries(pegs).forEach(([name, pile]) => pile.forEach((disc, level) => {
    film.box(`d${disc}`, PEGS[name], base - thick * (level + 0.5), disc, {
      w: 34 + (disc / discs) * (wide - 34),
      h: thick - 3,
      size: 15,
      flat: true,
      tone: film.items.get(`d${disc}`)?.tone || 'base',
    });
  }));
  place();
  return ({ from, to }, count = 1) => {
    pegs[to].push(...pegs[from].splice(-count));
    place();
  };
}

/** Lista de linhas "texto = valor", que se junta uma a uma. */
const rows = (film, lines, { x = 240, y = 40, dy = 34 } = {}) => lines.forEach(([text, caption], index) => {
  film.text(`row${index}`, x, y + index * dy, text, { tone: index === lines.length - 1 ? 'pivot' : 'base' });
  film.shot(caption);
});

const least = (discs) => hanoiSteps(discs).length;

export default {
  'exp-hanoi-1': {
    height: 215,
    draw(film) {
      const move = tower(film, 3);
      film.shot('A torre tem de passar toda de A para C.');
      film.tone('pivot', 'd1');
      film.shot('Só se mexe um disco de cada vez.');
      film.answer();
      film.tone('base', 'd1');
      hanoiSteps(3).forEach((step, index, all) => {
        move(step);
        film.shot(`Movimento ${index + 1} de ${all.length}.`, 800);
      });
      film.shot(`3 discos: 2³ − 1 = ${least(3)} movimentos. Com n discos são 2ⁿ − 1.`, 2200);
      return '2ⁿ − 1';
    },
  },
  'exp-hanoi-2': {
    height: 215,
    draw(film) {
      const move = tower(film, 3);
      film.shot('O disco 3 está no fundo da torre.');
      film.tone('pivot', 'd3');
      film.shot('Tem de ir de A para C, sem quebrar as regras.');
      film.answer();
      move({ from: 'A', to: 'B' }, 2);
      film.tone('low', 'd1', 'd2');
      film.shot('Primeiro, os outros vão todos para B.', 1700);
      move({ from: 'A', to: 'C' });
      film.shot('A está livre por cima e C está vazia: o disco 3 passa.', 2000);
    },
  },
  'exp-hanoi-3': {
    height: 240,
    draw(film) {
      const move = tower(film, 4, { base: 205, thick: 24 });
      film.put('d4', { opacity: 0 });
      film.shot(`Com 3 discos são ${least(3)} movimentos.`);
      film.put('d4', { opacity: 1, tone: 'pivot' });
      film.shot('Entra um disco novo, o maior.');
      film.answer();
      move({ from: 'A', to: 'B' }, 3);
      film.shot(`Tirar os 3 de cima: ${least(3)} movimentos.`, 1700);
      move({ from: 'A', to: 'C' });
      film.shot('O disco novo: mais 1.');
      move({ from: 'B', to: 'C' }, 3);
      film.shot(`Voltar a pôr os 3 em cima: outra vez ${least(3)}.`, 1700);
      film.shot(`${least(3)} + 1 + ${least(3)} = ${least(4)}: o dobro mais 1.`, 2200);
      return 'dobro mais 1';
    },
  },
  'exp-pilha-1': {
    height: 215,
    draw(film) {
      const move = tower(film, 1, { base: 180, thick: 34 });
      film.text('call', 240, 40, 'hanoi(1): A para C', { tone: 'pivot' });
      film.shot('A recursão chegou a uma torre de 1 disco.');
      film.tone('pivot', 'd1');
      film.shot('O que faz esta chamada?');
      film.answer();
      move({ from: 'A', to: 'C' });
      film.shot('Move o disco diretamente para o destino.', 1700);
      film.tone('low', 'd1');
      film.text('call', 240, 40, 'hanoi(1) acabou', { tone: 'low' });
      film.shot('Não faz mais chamadas, e por isso a recursão para.', 2000);
    },
  },
  'exp-pilha-2': {
    height: 200,
    draw(film) {
      const stacks = hanoiCallStacks(4);
      const show = (stack) => {
        film.drop(...range(4, (level) => `c${level}`));
        stack.forEach(({ n, from, to }, level) => film.box(`c${level}`, 240, 172 - level * 38, `hanoi(${n}): ${from} para ${to}`, {
          w: 240, h: 34, flat: true, size: 17, tone: level === stack.length - 1 ? 'pivot' : 'base',
        }));
      };
      show(stacks[0].slice(0, 1));
      film.shot('hanoi(4) entra na pilha de chamadas.');
      show(stacks[0].slice(0, 2));
      film.shot('Cada chamada fica à espera das que fez.');
      film.answer();
      show(stacks[0].slice(0, 3));
      film.shot('O n desce 1 de cada vez.');
      let most = 0;
      stacks.slice(0, 8).forEach((stack, index) => {
        most = Math.max(most, stack.length);
        show(stack);
        film.shot(`Movimento ${index + 1}: ${stack.length} chamadas na pilha.`, 900);
      });
      show(stacks[0]);
      film.shot(`Com n = 4, a pilha nunca passa de ${most} chamadas: no máximo n.`, 2200);
    },
  },
  'exp-pilha-3': {
    height: 200,
    draw(film) {
      film.box('n', 240, 34, 'hanoi(n)', { w: 130, h: 36, tone: 'pivot' });
      film.shot('Uma chamada com n discos.');
      film.text('ask', 240, 110, 'T(n) = ?');
      film.shot('De que chamadas mais pequenas é feito o tempo dela?');
      film.answer();
      film.drop('ask');
      film.box('a', 92, 110, 'hanoi(n − 1)', { w: 140, h: 36, size: 17 });
      film.link('n-a', 'n', 'a');
      film.shot('Tirar os n − 1 de cima: uma chamada.');
      film.box('m', 240, 110, 'mover', {
        w: 90, h: 36, size: 17, tone: 'low',
      });
      film.link('n-m', 'n', 'm');
      film.shot('Mover o disco n: tempo constante.');
      film.box('b', 388, 110, 'hanoi(n − 1)', { w: 140, h: 36, size: 17 });
      film.link('n-b', 'n', 'b');
      film.shot('Pôr os n − 1 em cima: outra chamada.');
      film.text('sum', 240, 175, 'T(n) = 2T(n − 1) + O(1)', { tone: 'pivot' });
      film.shot('Duas chamadas com n − 1 e um movimento.', 2200);
      return 'T(n) = 2T(n − 1) + O(1)';
    },
  },
  'exp-pesq-1': {
    height: 150,
    draw(film) {
      const left = 30;
      const full = 420;
      const show = (size) => film.box('part', left + (full * size) / 2000, 60, '', {
        w: Math.max(4, (full * size) / 1000), h: 44, flat: true,
      });
      film.curve('all', [[left, 92], [left + full, 92]], { tone: 'dim' });
      show(1000);
      film.text('count', 240, 125, 'Faltam ver 1000');
      film.shot('No início, x pode estar em qualquer dos 1000.');
      film.tone('pivot', 'part');
      film.shot('Cada passo visita o elemento do meio.');
      film.answer();
      film.tone('base', 'part');
      let size = 1000;
      let steps = 0;
      while (size) {
        size = Math.floor(size / 2);
        steps += 1;
        if (size) show(size);
        else film.drop('part');
        film.text('count', 240, 125, size ? `Faltam ver ${size}` : `${steps} passos`, { tone: size ? 'base' : 'pivot' });
        film.shot(`Passo ${steps}: ${size ? 'sobra, no máximo, metade' : 'já não falta nenhum'}.`, 800);
      }
      film.shot(`No pior caso são ${steps} elementos visitados, e não 1000.`, 2000);
      return String(steps);
    },
  },
  'exp-pesq-2': {
    height: 190,
    draw(film) {
      const sorted = [3, 6, 9, 12, 15, 18, 21];
      const ids = film.row('s', sorted, { y: 60 });
      film.text('x', 240, 16, 'x = 18');
      film.shot('Um array ordenado, e procura-se 18.');
      film.tone('pivot', ids[3]);
      film.shot('O elemento do meio é 12, menor do que 18.');
      film.answer();
      film.tone('dim', ids.slice(0, 4));
      film.shot('Ordenado: à esquerda do 12 é tudo menor. Fica de fora sem se ver.', 2100);
      const mixed = film.row('m', [18, 3, 21, 12, 6, 15, 9], { y: 140 });
      film.tone('pivot', mixed[3]);
      film.shot('Baralhado: o meio também é 12.', 1700);
      film.tone('low', mixed[0]);
      film.shot('Mas o 18 está à esquerda. Deitar fora esse lado perdia-o.', 2200);
    },
  },
  'exp-pesq-3': {
    height: 130,
    draw(film) {
      const values = [4, 8, 13, 17, 22, 26, 31];
      const target = 15;
      const { steps, end } = binarySearchSteps(values, target);
      const x = (index) => 240 + (index - 3) * 46;
      const bounds = ({ l, r }) => {
        film.text('l', x(l) - (l === r ? 9 : 0), 110, 'l', { tone: 'low' });
        film.text('r', x(r) + (l === r ? 9 : 0), 110, 'r', { tone: 'high' });
      };
      const ids = film.row('a', values, { y: 60 });
      film.text('x', 240, 16, `x = ${target}`);
      film.shot(`Procura-se ${target}, que não está no array.`);
      bounds(steps[0]);
      film.shot('O l e o r marcam o que falta ver.');
      film.answer();
      steps.forEach(({ m }, index) => {
        film.tone('pivot', ids[m]);
        film.shot(`A[${m}] = ${values[m]} é ${values[m] < target ? 'menor' : 'maior'} do que ${target}.`, 1100);
        const next = steps[index + 1] || end;
        film.tone('dim', ids.filter((_, at) => at < next.l || at > next.r));
        bounds(next);
        film.shot(`Agora l = ${next.l} e r = ${next.r}.`, 1100);
      });
      film.shot(`l = ${end.l} é maior do que r = ${end.r}: devolve −1.`, 2200);
    },
  },
  'exp-desafio-1': {
    height: 190,
    draw(film) {
      film.text('ask', 240, 40, '10 discos, 1 movimento por segundo');
      film.shot('Cada movimento demora 1 segundo.');
      film.text('ask2', 240, 80, 'Quantos movimentos são?');
      film.shot('Falta saber quantos são, no mínimo.');
      film.answer();
      film.drop('ask', 'ask2');
      const minutes = Math.round(least(10) / 60);
      rows(film, [
        [`5 discos: ${least(5)} movimentos`, 'Com 5 discos ainda é pouco mais de meio minuto.'],
        [`8 discos: ${least(8)} movimentos`, 'Cada disco a mais duplica o tempo.'],
        [`10 discos: ${least(10)} movimentos`, `Com 10 discos são ${least(10)} segundos.`],
        [`${least(10)} ÷ 60 ≈ ${minutes} minutos`, `Dá cerca de ${minutes} minutos.`],
      ]);
      return `${minutes} minutos`;
    },
  },
  'exp-desafio-2': {
    height: 215,
    draw(film) {
      const move = tower(film, 3);
      film.shot('O disco 1 é o mais pequeno, no topo.');
      film.tone('pivot', 'd1');
      film.shot('Em que movimentos é que ele muda de haste?');
      film.answer();
      hanoiSteps(3).forEach((step, index) => {
        move(step);
        film.shot(`Movimento ${index + 1}: ${step.disc === 1 ? 'disco 1' : `outro, o disco ${step.disc}`}.`, 1000);
      });
      film.shot('Sim, não, sim, não: o disco 1 mexe-se nos movimentos ímpares.', 2200);
    },
  },
  'exp-desafio-3': {
    height: 215,
    draw(film) {
      const times = range(5, (index) => hanoiSteps(5).filter(({ disc }) => disc === index + 1).length);
      const y = (disc) => 24 + (disc - 1) * 40;
      range(5, (index) => film.box(`d${index + 1}`, 130, y(index + 1), index + 1, {
        w: 60 + index * 30, h: 32, flat: true,
      }));
      film.shot('São 31 movimentos ao todo, com 5 discos.');
      film.tone('pivot', 'd5');
      film.shot('Quantos deles são do disco 5?');
      film.answer();
      [1, 2, 3, 4, 5].forEach((disc) => {
        const count = times[disc - 1];
        film.text(`t${disc}`, 330, y(disc), count === 1 ? '1 vez' : `${count} vezes`, { tone: disc === 5 ? 'pivot' : 'base' });
        film.shot(`O disco ${disc} mexe-se ${count === 1 ? '1 vez' : `${count} vezes`}.`, 1000);
      });
      film.shot('O maior vai uma só vez, direto para o destino.', 2000);
      return String(times[4]);
    },
  },
};
