import { shuffle } from '../engine/exam';
import { partitionSteps } from '../engine/steps';
import { Hero } from '../scene/hero';
import { voice } from '../ui/sound';

const CODE = `
def partition(S, l, r):
    x = S[r]
    i = l - 1
    for j in range(l, r):
        if S[j] <= x:
            i = i + 1
            S[i], S[j] = S[j], S[i]
    S[i+1], S[r] = S[r], S[i+1]
    return i + 1
`;

function randomArray(size) {
  const values = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, size);
  const sorted = [...values].sort((a, b) => a - b);
  // O pivô fica perto do meio, para haver elementos dos dois lados.
  const pivot = sorted[Math.floor(size / 2)];
  return [...values.filter((value) => value !== pivot), pivot];
}

/** Monta o array na memória e devolve as ações que a demonstração e o jogador usam. */
function setup({ board }, input, tints) {
  const array = [...input];
  const { length } = array;
  const pivot = array[length - 1];
  const { narrow } = board;
  const x = (index) => board.slotX(index, length);
  // No telemóvel sobra altura: os blocos ficam mais altos, na mesma proporção entre si.
  const size = (value) => (narrow ? 1 + value * 0.24 : 0.95 + value * 0.2);
  const left = tints ? board.pitch * 1.3 : 0.6;
  board.sound = voice;
  const box = { x: [x(0) - left, x(length - 1) + 0.6], y: [0, narrow ? 6.2 : 5], z: [-0.7, tints ? 2.7 : 1.5] };
  board.frame(box);
  board.scenery(box);
  array.forEach((value, index) => {
    board.cell(x(index), 0, narrow ? index : `S[${index}]`);
    board.trace([[x(index), -0.7], [x(index), -1.6]]);
    board.block(value, value, { x: x(index) }, { height: size(value) });
  });
  const label = () => array.forEach((value, index) => board.label(value, `${value}, posição ${index}${value === pivot ? ', pivô' : ''}`));
  label();
  const hero = new Hero(board);
  hero.enter(array[0], length * 45 + 420);
  if (tints) board.tint(pivot, 'pivot');
  const mark = (value) => {
    board.tint(value, value < pivot ? 'low' : 'high');
    board.sign(value, value < pivot ? '≤' : '>');
  };
  return {
    mark,
    hero,
    array,
    pivot,
    label,
    pointers(i, j) {
      hero.hop(array[j]);
      if (!tints) return;
      board.pointer('j', x(j), { side: 1 });
      board.pointer('i', i < 0 ? x(0) - board.pitch * 0.85 : x(i), { color: '#ffd35c', side: -1 });
    },
    async swap(from, to) {
      const [moving, other] = [array[from], array[to]];
      [array[from], array[to]] = [other, moving];
      await hero.carry(moving, () => board.swap(moving, other, { gap: 0.2 }));
      label();
    },
    finish() {
      array.filter((value) => value !== pivot).forEach(mark);
      board.tint(pivot, 'pivot');
      // Ouvem-se os graves, o pivô e depois os agudos.
      board.sing([...array]);
      hero.hop(pivot);
      hero.feel('dominou');
    },
  };
}

async function demo(ctx, input) {
  const memory = setup(ctx, input, true);
  const { array, pivot } = memory;
  const { moves } = partitionSteps(input);
  let done = 0;
  ctx.lines(2, 3);
  ctx.say(`O pivô é o último elemento: x = ${pivot}. O i começa antes do array.`);
  memory.pointers(-1, 0);
  await ctx.beat(2200);
  for (let j = 0; j < array.length - 1; j += 1) {
    const value = array[j];
    ctx.lines(4, 5);
    ctx.say(`${value} ≤ ${pivot}?`);
    memory.pointers(done - 1, j);
    memory.hero.feel('pensar');
    await ctx.beat(900);
    if (moves[done].from === j) {
      const { to } = moves[done];
      ctx.lines(6, 7);
      ctx.say(to === j ? `Sim: o i avança para ${to}, e o ${value} já lá está.` : `Sim: o i avança para ${to} e S[${to}] troca com S[${j}].`);
      memory.pointers(to, j);
      await memory.swap(j, to);
      memory.mark(value);
      done += 1;
      await ctx.beat(500);
    } else {
      ctx.say(`Não: ${value} > ${pivot}, o j segue.`);
      memory.hero.feel('calma');
      memory.mark(value);
      await ctx.beat(800);
    }
  }
  const last = moves[done];
  ctx.lines(8, 9);
  ctx.say(`O j chegou ao fim. O pivô troca com S[i+1], que é S[${last.to}].`);
  await ctx.beat(1000);
  await memory.swap(last.from, last.to);
  memory.finish();
  ctx.say(`À esquerda do ${pivot} está o que é ≤ ${pivot}. À direita, o que é maior.`);
}

async function play(ctx, input, { help }) {
  const { board } = ctx;
  const memory = setup(ctx, input, help > 1);
  const { array, pivot, hero } = memory;
  const hit = (text) => {
    ctx.hit(text);
    hero.feel('feliz', 1100);
  };
  const miss = (text) => {
    ctx.miss(text, 'particao');
    hero.feel('ups', 1600);
  };
  const { moves } = partitionSteps(input);
  const end = array.length - 1;
  let j = 0;
  ctx.say('');
  memory.pointers(-1, 0);

  /** Mostra o que a jogada errada faria ao array e volta atrás. */
  const tryWrong = async (from, to, text) => {
    const value = array[from];
    const before = board.blocks.get(value).tint;
    board.stopPicking();
    miss(text);
    board.tint(value, 'bad');
    await memory.swap(from, to);
    hero.feel('ups');
    await board.wait(1100);
    await memory.swap(to, from);
    board.tint(value, before);
  };

  for (let step = 0; step < moves.length; step += 1) {
    const { from, to } = moves[step];
    const value = array[from];
    const isPivot = from === end;

    for (let found = false; !found;) {
      ctx.ask('Que elemento muda de lugar a seguir?', help > 1 ? `O j anda da esquerda para a direita à procura de valores ≤ ${pivot}. No fim, move-se o pivô.` : `Partition com o pivô à direita, x = ${pivot}.`);
      const picked = await board.pick();
      const index = array.indexOf(picked);
      found = index === from;
      if (!found) {
        if (index < step) {
          miss(`O ${picked} já está na zona dos ≤ ${pivot}.`);
          await board.shake(picked);
        } else if (picked > pivot) {
          await tryWrong(index, step, `Assim, o ${picked} entrava na zona dos ≤ ${pivot}. Como ${picked} > ${pivot}, o j passa sem trocar.`);
        } else if (index === end) {
          await tryWrong(index, step, 'Assim, o pivô saía do fim antes do tempo. Ainda há valores ≤ pivô que o j não viu.');
        } else {
          miss(`${picked} ≤ ${pivot}, mas o j encontra primeiro outro valor ≤ ${pivot}, mais à esquerda.`);
          await board.shake(picked);
        }
        board.focus(picked);
      }
    }

    board.stopPicking();
    ctx.lines(...(isPivot ? [8] : [5]));
    while (j < from) {
      memory.pointers(step - 1, j);
      if (help > 1) {
        if (j >= step && array[j] > pivot) memory.mark(array[j]);
        await board.wait(200);
      }
      j += 1;
    }
    memory.pointers(step - 1, from);
    await board.move(value, { y: 0.7 }, { ms: 220 });
    hit(isPivot ? 'Certo: o j chegou ao fim, falta o pivô.' : `Certo: ${value} ≤ ${pivot}.`);

    for (let placed = false; !placed;) {
      ctx.ask(`Com que posição troca o ${value}?`, help > 1 ? 'Toca no destino. Se já está no sítio certo, toca nele outra vez.' : 'Toca no destino.');
      board.focus(value);
      const target = array.indexOf(await board.pick());
      placed = target === to;
      if (!placed) {
        const zone = isPivot ? 'O pivô troca com S[i+1], o primeiro dos maiores.' : 'O i só avança uma posição de cada vez.';
        await tryWrong(from, target, target < to
          ? `Assim, o ${array[target]} saía da zona dos ≤ ${pivot}, onde já estava bem. ${zone}`
          : `Assim, S[${to}] ficava com o ${array[to]}, fora do sítio. ${zone}`);
        await board.move(value, { y: 0.7 }, { ms: 200 });
      }
    }

    board.stopPicking();
    ctx.lines(...(isPivot ? [8, 9] : [6, 7]));
    if (!isPivot) memory.pointers(to, from);
    await memory.swap(from, to);
    if (help > 1 && !isPivot) memory.mark(value);
    hit(from === to ? `Certo: o ${value} fica em S[${to}].` : `Certo: S[${from}] e S[${to}] trocaram.`);
    j = from + 1;
  }
  memory.finish();
  ctx.ask(`O ${pivot} ficou na sua posição final`, `Resultado: [${array.join(', ')}].`);
}

export default {
  id: 'partition',
  sound: true,
  title: 'O partition do quicksort',
  summary: 'Separa os valores à volta do pivô, com as trocas certas e pela ordem certa.',
  watch: 'Vê como o partition separa os valores à volta do pivô',
  lesson: 'O quicksort repete este partition de cada lado do pivô, até não sobrar nada por separar.',
  code: { title: 'partition em Python', text: CODE },
  guided: [
    { help: 2, make: () => [7, 2, 9, 4, 3, 8, 5] },
    { help: 1, make: () => randomArray(6) },
  ],
  solo: () => randomArray(8),
  demo,
  play,
};
