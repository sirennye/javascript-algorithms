import { shuffle } from '../engine/exam';
import { mergeSteps } from '../engine/steps';
import { voice } from '../ui/sound';

const CODE = `
def merge(L, R):
    S, i, j = [], 0, 0
    while i < len(L) and j < len(R):
        if L[i] <= R[j]:
            S.append(L[i]); i += 1
        else:
            S.append(R[j]); j += 1
    return S + L[i:] + R[j:]
`;

const BACK = -2.1;
const FRONT = 1.6;
const GAP = 0.45;

const randomArray = (size) => shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, size);

/** Array S à frente e, atrás, o espaço extra para onde sobem as metades L e R. */
function setup({ board }, input) {
  const { length } = input;
  const { narrow } = board;
  const x = (index) => board.slotX(index, length);
  board.sound = voice;
  const box = { x: [x(0) - 1.1, x(length - 1) + 1.1], y: [0, narrow ? 2.6 : 1.9], z: [BACK - 0.6, FRONT + 1.4] };
  board.frame(box, 0.85);
  board.scenery(box);
  input.forEach((value, index) => {
    board.cell(x(index), FRONT, narrow ? index : `S[${index}]`);
    board.trace([[x(index), FRONT - 0.7], [x(index), BACK + 0.7]]);
    board.block(value, value, { x: x(index), z: FRONT }, { rise: narrow ? 0.22 : 0.12 });
    board.label(value, `${value}, em S[${index}]`);
  });
  return {
    x,
    /** Copia as duas metades para fora do array. */
    lift({ left, right, start }) {
      const rise = (values, from, shift, name) => values.map((value, index) => {
        board.tint(value, 'base');
        board.label(value, `${value}, na metade ${name}`);
        return board.move(value, { x: x(from + index) + shift, z: BACK }, { lift: 1.2 });
      });
      return Promise.all([
        ...rise(left, start, -GAP, 'L'), ...rise(right, start + left.length, GAP, 'R'),
      ]);
    },
    drop(value, slot, options) {
      board.label(value, `${value}, em S[${slot}]`);
      return board.move(value, { x: x(slot), z: FRONT }, { lift: 1.4, ...options });
    },
  };
}

const list = (values) => `[${values.join(', ')}]`;

async function demo(ctx, input) {
  const { board } = ctx;
  const memory = setup(ctx, input);
  const merges = mergeSteps(input);
  ctx.say('Primeiro divide ao meio, até sobrar um elemento em cada parte.');
  await ctx.beat(1200);
  // Afasta as partes, um nível de divisão de cada vez.
  let parts = [[0, input.length]];
  while (parts.some(([, size]) => size > 1)) {
    parts = parts.flatMap(([start, size]) => {
      const half = Math.floor(size / 2);
      return size > 1 ? [[start, half], [start + half, size - half]] : [[start, size]];
    });
    const middle = (parts.length - 1) / 2;
    await Promise.all(parts.flatMap(([start, size], part) => (
      input.slice(start, start + size).map((value, offset) => {
        const x = memory.x(start + offset) + (part - middle) * 0.12;
        return board.move(value, { x }, { ms: 350 });
      })
    )));
    await ctx.beat(450);
  }

  for (let index = 0; index < merges.length; index += 1) {
    const merge = merges[index];
    const {
      left, right, picks, result, start,
    } = merge;
    const heads = { left: [...left], right: [...right] };
    ctx.lines(2);
    ctx.say(`Fusão ${index + 1}: ${list(left)} com ${list(right)}.`);
    await memory.lift(merge);
    await ctx.beat(500);
    for (let slot = 0; slot < picks.length; slot += 1) {
      const small = Math.min(heads.left[0], heads.right[0]);
      ctx.lines(...(picks[slot] === 'left' ? [4, 5] : [6, 7]));
      ctx.say(`Cabeças ${heads.left[0]} e ${heads.right[0]}: entra o ${small}.`);
      await ctx.beat(350);
      heads[picks[slot]].shift();
      await memory.drop(small, start + slot);
      board.tint(small, 'low');
    }
    ctx.lines(8);
    ctx.say(`Uma metade acabou. O resto entra sem comparar: ${list([...heads.left, ...heads.right])}.`);
    await Promise.all(result.slice(picks.length).map((value, offset) => {
      board.tint(value, 'low');
      return memory.drop(value, start + picks.length + offset);
    }));
    await ctx.beat(450);
  }
  board.sing(merges[merges.length - 1].result);
  ctx.say('Ordenado. As metades foram copiadas para fora do array: é a memória extra, O(n).');
}

async function play(ctx, input, { help }) {
  const { board } = ctx;
  const memory = setup(ctx, input);
  const merges = mergeSteps(input);

  for (let index = 0; index < merges.length; index += 1) {
    const merge = merges[index];
    const {
      left, right, picks, result, start,
    } = merge;
    const heads = { left: [...left], right: [...right] };
    ctx.ask('Que elemento entra a seguir em S?', `Fusão ${index + 1} de ${merges.length}: L = ${list(left)}, R = ${list(right)}.${help > 1 ? ' Compara as duas cabeças e toca na menor.' : ''}`);
    ctx.lines(2);
    await memory.lift(merge);

    for (let slot = 0; slot < picks.length;) {
      const small = Math.min(heads.left[0], heads.right[0]);
      const large = Math.max(heads.left[0], heads.right[0]);
      if (help > 1) {
        board.tint(small, 'pivot');
        board.tint(large, 'pivot');
      }
      const picked = await board.pick([...heads.left, ...heads.right]);
      board.stopPicking();
      if (picked === small) {
        ctx.lines(...(picks[slot] === 'left' ? [4, 5] : [6, 7]));
        ctx.hit(`Certo: ${small} ≤ ${large}, entra o ${small}.`);
        heads[picks[slot]].shift();
        await memory.drop(small, start + slot, { ms: 380 });
        board.tint(small, help ? 'low' : 'base');
        slot += 1;
      } else if (picked === large) {
        const { x: home } = board.blocks.get(large).group.position;
        const before = board.blocks.get(large).tint;
        ctx.miss(`Assim, o ${large} ficava antes do ${small} e S deixava de estar ordenado. Entra a cabeça menor.`, 'fusao');
        board.tint(large, 'bad');
        await memory.drop(large, start + slot);
        await board.wait(1000);
        await board.move(large, { x: home, z: BACK }, { lift: 1.2 });
        board.tint(large, before);
        board.label(large, `${large}, na metade ${heads.left[0] === large ? 'L' : 'R'}`);
      } else {
        ctx.miss(`O ${picked} ainda tem outro à frente. O merge só compara as cabeças, o primeiro elemento de cada metade.`, 'fusao');
        await board.shake(picked);
      }
    }

    const rest = result.slice(picks.length);
    ctx.lines(8);
    ctx.say(`Uma metade acabou, por isso ${rest.length === 1 ? `o ${rest[0]} entra` : `${list(rest)} entram`} sem comparar.`, 'hit');
    await Promise.all(rest.map((value, offset) => {
      board.tint(value, help ? 'low' : 'base');
      return memory.drop(value, start + picks.length + offset);
    }));
    await board.wait(500);
  }
  input.forEach((value) => board.tint(value, 'low'));
  board.sing(merges[merges.length - 1].result);
  ctx.ask('Array ordenado', `Fizeste ${merges.length} fusões. O resultado é ${list(merges[merges.length - 1].result)}.`);
}

export default {
  id: 'merge-sort',
  sound: true,
  title: 'As fusões do merge sort',
  summary: 'Junta metades já ordenadas, escolhendo sempre a cabeça que entra a seguir.',
  watch: 'Vê como o merge sort divide e volta a juntar',
  lesson: 'São cerca de log n níveis de fusões e cada nível custa O(n), seja qual for o array.',
  code: { title: 'merge em Python', text: CODE },
  guided: [
    { help: 2, make: () => [6, 2, 9, 4, 7, 1] },
    { help: 1, make: () => randomArray(5) },
  ],
  solo: () => randomArray(7),
  demo,
  play,
};
