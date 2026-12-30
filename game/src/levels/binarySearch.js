import { binarySearchSteps } from '../engine/steps';

const CODE = `
def pesquisa(A, x, l, r):
    if l > r:
        return -1
    m = (l + r) // 2
    if A[m] == x:
        return m
    if A[m] < x:
        return pesquisa(A, x, m+1, r)
    return pesquisa(A, x, l, m-1)
`;

const SLIDES = [5, 7, 8, 10, 12, 14, 17, 19, 20, 25, 27, 29];
const id = (index) => `casa-${index}`;

function randomSearch(present) {
  let value = Math.floor(Math.random() * 4) + 1;
  const array = Array.from({ length: 12 }, () => {
    value += Math.floor(Math.random() * 5) + 2;
    return value;
  });
  const chosen = array[Math.floor(Math.random() * 12)];
  return { array, target: present ? chosen : chosen + 1 };
}

/** Array na placa. Nos ecrãs estreitos parte-se em duas filas. */
function setup(ctx, { array, target }) {
  const { board } = ctx;
  const { narrow } = board;
  board.tight = true;
  const columns = narrow ? array.length / 2 : array.length;
  const rows = array.length / columns;
  const place = (index) => {
    // Os ponteiros podem ficar uma casa antes ou depois do array.
    const row = Math.min(rows - 1, Math.max(0, Math.floor(index / columns)));
    return { x: board.slotX(index - row * columns, columns), z: (row - (rows - 1) / 2) * 5.6 };
  };
  const most = Math.max(...array);
  const size = (value) => (narrow ? 0.75 + (value / most) * 0.7 : 0.8 + (value / most) * 2);
  const side = place(columns - 1).x + 1.3;
  const depth = place(array.length - 1).z;
  const box = { x: [-side, side], y: [0, size(most)], z: [-depth - 1.2, depth + 2.7] };
  board.frame(box, narrow ? 1 : 0.6);
  board.scenery(box);
  array.forEach((value, index) => {
    const { x, z } = place(index);
    board.cell(x, z, index);
    board.block(id(index), value, { x, z }, { height: size(value) });
    board.label(id(index), `${value}, posição ${index}`);
  });
  const calls = [];
  const out = new Set();
  return {
    pointers(l, r) {
      board.pointer('l', place(l).x, { z: place(l).z, side: -1 });
      board.pointer('r', place(r).x, { z: place(r).z, side: 1 });
    },
    middle: (m) => board.spark({ x: place(m).x, y: size(array[m]) + 0.45, z: place(m).z }),
    call(l, r) {
      calls.push(`pesquisa(A, ${target}, ${l}, ${r})`);
      ctx.calls(calls);
    },
    /** O que fica fora de [l, r] recua e apaga-se. */
    narrowTo(l, r) {
      return Promise.all(array.map((value, index) => {
        if ((index >= l && index <= r) || out.has(index)) return null;
        out.add(index);
        board.tint(id(index), 'off');
        return board.move(id(index), { z: place(index).z - 0.5 }, { ms: 420 });
      }));
    },
  };
}

const compare = (value, target) => (value < target ? 'menor' : 'maior');

async function demo(ctx, input) {
  const { board } = ctx;
  const { array, target } = input;
  const { steps, found, end } = binarySearchSteps(array, target);
  const memory = setup(ctx, input);
  ctx.lines(1);
  ctx.say(`Procura-se ${target}. No início, l e r apanham o array todo.`);
  for (let step = 0; step < steps.length; step += 1) {
    const { l, r, m } = steps[step];
    memory.pointers(l, r);
    memory.call(l, r);
    await ctx.beat(step ? 900 : 1900);
    ctx.lines(4);
    ctx.say(`m = (${l} + ${r}) // 2 = ${m}. O elemento a visitar é A[${m}].`);
    await memory.middle(m);
    board.tint(id(m), 'pivot');
    await ctx.beat(1500);
    if (m === found) {
      ctx.lines(5, 6);
      board.tint(id(m), 'low');
      ctx.say(`A[${m}] = ${target}. Encontrado em ${steps.length} passos, num array de ${array.length}.`);
      return;
    }
    const next = steps[step + 1] || end;
    const right = array[m] < target;
    ctx.lines(...(right ? [7, 8] : [9]));
    ctx.say(`${array[m]} é ${compare(array[m], target)} do que ${target}: metade do que faltava fica de fora.`);
    await memory.narrowTo(next.l, next.r);
    await ctx.beat(1200);
  }
  memory.pointers(end.l, end.r);
  memory.call(end.l, end.r);
  ctx.lines(2, 3);
  ctx.say(`O l passou o r: o ${target} não está no array, e a função devolve −1.`);
}

async function play(ctx, input, { help }) {
  const { board } = ctx;
  const { array, target } = input;
  const { steps, found, end } = binarySearchSteps(array, target);
  const memory = setup(ctx, input);
  const ids = array.map((_, index) => id(index));
  ctx.say('');
  const begin = ({ l, r }) => {
    if (help) memory.pointers(l, r);
    if (help) memory.call(l, r);
  };
  begin(steps[0]);

  for (let step = 0; ;) {
    const { l, r, m } = steps[step] || end;
    ctx.ask(`Procura x = ${target}. Que elemento é visitado a seguir?`, help > 1
      ? 'Calcula m = (l + r) // 2 e toca em A[m]. Os números no chão são os índices.'
      : 'Toca em A[m], ou diz que x não está no array.');
    const picked = await ctx.pickOr(ids, 'x não está no array');
    const index = ids.indexOf(picked);
    if (!steps[step]) {
      if (!picked) break;
      ctx.miss(`Já não há elementos entre l e r: l = ${l} e r = ${r}.`, 'meio');
      await board.shake(picked);
    } else if (!picked) {
      ctx.miss(`Ainda há elementos por ver entre l = ${l} e r = ${r}, por isso a pesquisa continua.`, 'meio');
    } else if (index !== m) {
      ctx.miss(`O meio é m = (${l} + ${r}) // 2 = ${m}, e não ${index}.`, 'meio');
      const before = board.blocks.get(picked).tint;
      board.tint(picked, 'bad');
      await board.shake(picked);
      board.tint(picked, before);
      board.focus(picked);
    } else {
      await memory.middle(m);
      board.tint(picked, m === found ? 'low' : 'pivot');
      if (m === found) {
        ctx.lines(5, 6);
        ctx.hit(`A[${m}] = ${target}. Encontrado em ${steps.length} ${steps.length === 1 ? 'passo' : 'passos'}.`);
        break;
      }
      const right = array[m] < target;
      ctx.lines(...(right ? [7, 8] : [9]));
      ctx.hit(`A[${m}] = ${array[m]} é ${compare(array[m], target)} do que ${target}: segue para a ${right ? 'direita' : 'esquerda'}.`);
      step += 1;
      const next = steps[step] || end;
      if (help > 1) await memory.narrowTo(next.l, next.r);
      begin(next);
    }
  }
  if (found < 0) {
    ctx.lines(2, 3);
    ctx.hit('Certo: l passou r, e a função devolve −1.');
  }
  ctx.controls.replaceChildren();
  ctx.ask(found < 0 ? `O ${target} não está no array` : `O ${target} está em A[${found}]`, `Bastou visitar ${steps.length} de ${array.length} elementos.`);
}

export default {
  id: 'pesquisa-binaria',
  title: 'Pesquisa binária',
  summary: 'Descobre que A[m] a recursão visita a seguir, até encontrar x ou ficar sem array.',
  watch: 'Vê como cada chamada deita fora metade do array',
  lesson: 'A cada passo sobra metade do array: por isso são O(log n) passos. Só funciona porque o array está ordenado.',
  code: { title: 'Pesquisa binária recursiva', text: CODE },
  watchInput: () => ({ array: SLIDES, target: 20 }),
  guided: [
    { help: 2, make: () => ({ array: SLIDES, target: 7 }) },
    { help: 2, make: () => ({ array: SLIDES, target: 18 }) },
    { help: 1, make: () => randomSearch(true) },
  ],
  solo: () => randomSearch(Math.random() < 0.6),
  demo,
  play,
};
