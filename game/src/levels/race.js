import { h } from '../ui/dom';
import { shuffle } from '../engine/exam';
import { countComparisons } from '../engine/steps';

const NAMES = {
  selection: 'Selection sort', insertion: 'Insertion sort', merge: 'Merge sort', quick: 'Quicksort (pivô à direita)',
};
const SIZE = 32;
const sorted = Array.from({ length: SIZE }, (_, index) => index + 1);

const ROUNDS = [
  {
    title: 'Array baralhado',
    make: () => shuffle(sorted),
    runners: ['selection', 'insertion', 'merge', 'quick'],
    why: 'O merge sort e o quicksort fazem cerca de n log n comparações. Os outros dois são O(n²). Aqui só contamos comparações: na prática, o quicksort costuma ganhar por trabalhar no próprio array.',
  },
  {
    title: 'Array já ordenado',
    make: () => sorted,
    runners: ['selection', 'insertion', 'merge', 'quick'],
    why: 'O insertion sort só confirma que cada elemento está no sítio: n − 1 comparações. O selection sort procura o mínimo na mesma.',
  },
  {
    title: 'Array por ordem inversa',
    make: () => [...sorted].reverse(),
    runners: ['insertion', 'merge', 'quick'],
    why: 'Com o pivô à direita, cada partition deixa um lado vazio: é o pior caso do quicksort, O(n²). O merge sort divide sempre ao meio.',
  },
];

export default {
  id: 'corrida',
  title: 'Desafio: a corrida',
  summary: 'Aposta no algoritmo que ordena com menos comparações, para três arrays diferentes.',
  start(api) {
    let round = 0;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const input = h('div', { class: 'bars', role: 'img' });
    const lanes = h('div', { class: 'lanes' });
    const next = h('button', { type: 'button', class: 'main', hidden: true }, 'Próxima corrida');

    const setup = () => {
      const { title, make, runners } = ROUNDS[round];
      const array = make();
      const counts = countComparisons(array);
      const least = Math.min(...runners.map((name) => counts[name]));
      const most = Math.max(...runners.map((name) => counts[name]));
      input.setAttribute('aria-label', `${title}, com ${SIZE} elementos`);
      input.replaceChildren(...array.map((value) => h('i', { style: `height:${(value / SIZE) * 100}%` })));
      api.ask(`${title}: quem acaba com menos comparações?`, `São ${SIZE} elementos. Toca no algoritmo em que apostas.`);
      api.say('');

      const buttons = runners.map((name) => {
        const fill = h('span', { class: 'fill' });
        const count = h('span', { class: 'count' });
        const button = h('button', { type: 'button', class: 'lane' }, fill, h('span', { class: 'lane-name' }, NAMES[name]), count);
        button.addEventListener('click', () => {
          button.classList.add('bet');
          buttons.forEach((item) => { item.element.disabled = true; });
          // Todos fazem uma comparação por instante; a pista acaba quando o array está ordenado.
          const duration = calm ? 0 : 2600;
          const start = performance.now();
          const tick = (now) => {
            const elapsed = duration ? Math.min(1, (now - start) / duration) : 1;
            buttons.forEach((item) => {
              const made = Math.min(counts[item.name], Math.round(elapsed * most));
              item.fill.style.scale = `${made / counts[item.name]} 1`;
              item.count.textContent = `${made} comparações`;
              item.element.classList.toggle('won', made === least && counts[item.name] === least);
            });
            if (elapsed < 1) {
              if (button.isConnected) requestAnimationFrame(tick);
              return;
            }
            const winner = runners.find((item) => counts[item] === least);
            const { why } = ROUNDS[round];
            if (counts[name] === least) api.hit(`Aposta certa: ${counts[name]} comparações. ${why}`);
            else api.miss(`Ganhou o ${NAMES[winner]}, com ${least} comparações. ${why}`);
            api.progress(round + 1, ROUNDS.length);
            if (round === ROUNDS.length - 1) {
              api.finish({ perfect: 0, good: 1, text: 'O melhor algoritmo depende dos dados: olha para o array antes de escolher.' });
            } else {
              next.hidden = false;
              next.focus();
            }
          };
          requestAnimationFrame(tick);
        });
        return {
          name, fill, count, element: button,
        };
      });
      lanes.replaceChildren(...buttons.map(({ element }) => element));
    };

    next.addEventListener('click', () => {
      next.hidden = true;
      round += 1;
      setup();
    });

    api.board(input, lanes, h('div', { class: 'row' }, next));
    api.progress(0, ROUNDS.length);
    setup();
  },
};
