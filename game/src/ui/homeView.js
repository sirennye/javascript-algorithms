import { filmPlayer } from '../anim/player';
import { coverOf } from '../anim/scenes/covers';
import {
  awardsOf, clock, DAILY_SECONDS, streakOf, weekOf,
} from '../engine/habit';
import { STUDY_LEVELS, WORLDS, findLevel } from '../worlds';
import { dailyResult, questionOfDay } from './dailyView';
import { h } from './dom';
import { graphField } from './field';
import { glyph, mark } from './glyphs';
import { openMistakes } from './mistakesView';
import {
  examStatus, preference, setPreference, status, study, today,
} from './progress';
import { todayQueue } from './reviewView';
import { setSound, soundOn } from './sound';

/** Custo de cada tema e de cada nível, como aparece nas aulas. */
const COST = {
  1: 'O · Ω · Θ', 2: 'T(n − 1)', 3: 'Θ(n log n)', 4: 'O(n)', 5: 'O(1)', 6: 'O(log n)', 7: 'O(log n)', 8: 'Θ(1 + α)', 9: 'O(V + E)', 10: 'CSR',
};
const LEVEL_COST = {
  'hanoi-3': '2ⁿ − 1', 'hanoi-recursao': '2ⁿ − 1', 'hanoi-5': '2ⁿ − 1', 'pesquisa-binaria': 'O(log n)', partition: 'Θ(n)', 'merge-sort': 'Θ(n log n)', corrida: 'n² vs n log n', bst: 'O(h)', percursos: 'Θ(n)', avl: 'O(log n)',
};
const SHORT_NAME = { 1: 'Complexidade', 10: 'Matrizes' };
const STAGES = ['Ver', 'Praticar', 'Dominar'];
const REACHED = {
  novo: 0, visto: 1, praticado: 2, dominado: 3,
};
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

const statuses = (world) => [...world.levels.map(({ id }) => status(id)), examStatus(`exame-${world.id}`)];
const lit = (states) => states.filter((state) => ['praticado', 'dominado'].includes(state)).length;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const key = (text) => h('kbd', { 'aria-hidden': 'true' }, text);

/** Primeiro nível que ainda não foi praticado, pela ordem dos temas. */
function nextLevel() {
  return STUDY_LEVELS.find(({ id }) => ['novo', 'visto'].includes(status(id)))
    || STUDY_LEVELS.find(({ id }) => status(id) !== 'dominado');
}

function hero() {
  const next = nextLevel();
  const started = STUDY_LEVELS.some(({ id }) => status(id) !== 'novo');
  const level = next || STUDY_LEVELS.at(-1);
  const { world } = findLevel(level.id);
  const reached = REACHED[status(level.id)];
  const film = filmPlayer(coverOf(level.id), { cover: true });
  film.play('solve');
  let action = started ? 'Continuar' : 'Começar';
  if (!next) action = 'Treino misturado';
  return h('section', {
    class: 'card hero', 'aria-labelledby': 'heroi', onpointerenter: () => film.play('solve'),
  }, [
    h('div', { class: 'hero-text' }, [
      h('p', { class: 'eyebrow' }, h('span', {}, next ? world.name : 'Percurso completo'), h('span', { class: 'mono' }, LEVEL_COST[level.id])),
      h('h2', { id: 'heroi' }, next ? level.title : 'Dominaste todos os níveis'),
      h('p', { class: 'lead' }, next ? level.summary : 'Agora mistura os temas e descobre qual algoritmo serve a cada pergunta.'),
      h('ol', { class: 'stages', 'aria-label': `${reached} de 3 etapas feitas` }, STAGES.map((name, index) => h('li', { class: index < reached ? 'done' : null }, name))),
      h('a', { class: 'main go', href: next ? `#nivel-${level.id}` : '#treino', 'aria-keyshortcuts': 'Enter' }, action, key('Enter')),
    ]),
    h('div', { class: 'hero-art' }, film.element),
  ]);
}

function daily() {
  const question = questionOfDay();
  const result = dailyResult();
  let state = `${DAILY_SECONDS / 60} min`;
  if (result) state = result.right ? `Certo em ${clock(result.seconds)}` : 'Volta na revisão';
  return h('a', { class: `card daily ${result ? 'answered' : ''}`, href: '#desafio', 'aria-keyshortcuts': 'D' }, [
    h('p', { class: 'eyebrow' }, h('span', {}, 'Desafio do dia'), h('span', { class: `mono ${result && result.right ? 'good' : ''}` }, state)),
    h('p', { class: 'puzzle' }, question.enunciado),
    h('p', { class: 'foot' }, h('span', { class: 'link' }, result ? 'Repetir o desafio' : 'Resolver agora'), key('D')),
  ]);
}

function streak() {
  const count = streakOf(study(), today());
  const week = weekOf(study(), today());
  const played = week.filter(({ done }) => done).length;
  let text = 'Joga hoje para começar.';
  if (count) text = week.some((item) => item.today && item.done) ? 'Hoje já conta.' : 'Joga hoje para não a perder.';
  return h('section', { class: 'card stat', 'aria-label': `Sequência: ${plural(count, 'dia seguido', 'dias seguidos')}. ${plural(played, 'dia jogado', 'dias jogados')} esta semana.` }, [
    h('p', { class: 'eyebrow' }, 'Sequência'),
    h('p', { class: 'number' }, h('b', { class: 'mono' }, String(count)), count === 1 ? ' dia' : ' dias'),
    h('div', { class: 'week', 'aria-hidden': 'true' }, week.map(({ done, today: now }, index) => h('i', { class: `${done ? 'done' : ''} ${now ? 'now' : ''}` }, 'STQQSSD'[index]))),
    h('p', { class: 'small' }, text),
  ]);
}

function mastery(openAwards) {
  const states = WORLDS.flatMap(statuses);
  const done = lit(states);
  const awards = awardsOf(study());
  const won = awards.filter((award) => award.done).length;
  return h('button', { type: 'button', class: 'card stat', onclick: openAwards }, [
    h('span', { class: 'eyebrow' }, 'Domínio'),
    h('span', { class: 'number' }, h('b', { class: 'mono' }, String(done)), h('span', { class: 'mono of' }, `/${states.length}`)),
    h('span', { class: 'bar', 'aria-hidden': 'true' }, h('i', { style: `width: ${(done / states.length) * 100}%` })),
    h('span', { class: 'small' }, `${won} de ${awards.length} conquistas`),
  ]);
}

function journey() {
  const next = nextLevel();
  const here = next && findLevel(next.id).world.id;
  return h('nav', { class: 'card journey', 'aria-labelledby': 'percurso' }, [
    h('div', { class: 'eyebrow' }, h('h2', { id: 'percurso' }, 'Percurso'), h('span', { class: 'mono' }, `${WORLDS.length} estruturas e técnicas`)),
    h('ol', { class: 'track' }, WORLDS.map((world) => {
      const states = statuses(world);
      const count = lit(states);
      let kind = count === states.length ? 'done' : '';
      if (world.id === here) kind += ' here';
      const what = world.levels.length ? plural(world.levels.length, 'nível', 'níveis') : 'aula e exame';
      return h('li', { class: kind }, h('a', { href: `#mundo-${world.id}`, 'aria-label': `${world.name}: ${what}, ${count} de ${states.length} praticados${world.id === here ? ', estás aqui' : ''}` }, [
        glyph(world.id),
        h('span', { class: 'name' }, SHORT_NAME[world.id] || world.name),
        h('span', { class: 'mono cost' }, COST[world.id]),
        h('span', { class: 'pips' }, states.map((state) => h('i', { class: state }))),
      ]));
    })),
  ]);
}

const quick = (href, letter, title, text, extra = '') => h('a', { class: `card quick ${extra}`, href, 'aria-keyshortcuts': letter }, [
  h('b', {}, title), key(letter), h('span', { class: 'small' }, text),
]);

function dialog(title, ...content) {
  const element = h('dialog', { class: 'sheet', 'aria-label': title }, h('form', { method: 'dialog' }, h('div', { class: 'sheet-top' }, h('h2', {}, title), h('button', { class: 'plain', type: 'submit' }, 'Fechar', key('Esc'))), ...content));
  // Um toque fora do painel também o fecha.
  element.addEventListener('click', (event) => { if (event.target === element) element.close(); });
  return element;
}

const toggle = (text, more, on, change) => h('label', { class: 'toggle' }, h('span', {}, h('b', {}, text), h('span', { class: 'small' }, more)), h('input', {
  type: 'checkbox', role: 'switch', checked: on, onchange: (event) => change(event.target.checked),
}));

const SHORTCUTS = {
  d: '#desafio', r: '#revisao', t: '#treino', e: '#exame-geral',
};

/** Teclas da página inicial. Não atropelam a escrita, os painéis nem as teclas do navegador. */
function press(event) {
  const home = document.querySelector('.hub');
  if (!home) {
    window.removeEventListener('keydown', press);
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    document.querySelector('#opcoes').showModal();
    return;
  }
  if (!preference('atalhos')) return;
  if (event.key === 'Enter') {
    // Com o foco num botão ou ligação, o Enter é desse elemento.
    if (!event.target.closest('a, button')) home.querySelector('.go').click();
    return;
  }
  const letter = event.key.toLowerCase();
  if (/^\d$/.test(letter)) window.location.hash = `mundo-${letter === '0' ? 10 : letter}`;
  else if (SHORTCUTS[letter]) window.location.hash = SHORTCUTS[letter];
}

/** Só na primeira vez em cada visita é que os cartões entram um a um. */
let entered = false;

export function homeView() {
  const due = todayQueue().length;
  const mistakes = openMistakes().length;
  const field = graphField({ still: calm.matches || !preference('movimento') });
  const awards = dialog('Conquistas', h('ul', { class: 'awards' }, awardsOf(study()).map(({ name, how, done }) => h('li', { class: done ? 'done' : null }, h('b', {}, name), h('span', { class: 'small' }, how), h('span', { class: 'mono' }, done ? 'Feita' : 'Por fazer')))));
  const options = dialog(
    'Opções',
    toggle('Som', 'Cada bloco toca a nota do seu valor.', soundOn(), setSound),
    toggle('Fundo animado', 'O grafo por trás dos cartões.', preference('movimento'), (yes) => {
      setPreference('movimento', yes);
      field.pause(!yes || calm.matches);
    }),
    toggle('Atalhos de teclado', 'Enter, D, R, T, E e os números 1 a 0 para os temas.', preference('atalhos'), (yes) => {
      setPreference('atalhos', yes);
      document.querySelector('.hub').classList.toggle('no-keys', !yes);
    }),
  );
  options.id = 'opcoes';
  const grid = h('div', { class: 'bento' }, [
    hero(),
    daily(),
    streak(),
    mastery(() => awards.showModal()),
    journey(),
    quick('#revisao', 'R', 'Revisão', due ? `${due} para rever hoje` : 'Nada em atraso', due ? 'due' : ''),
    quick('#treino', 'T', 'Treino misturado', 'Seis temas baralhados'),
    quick('#exame-geral', 'E', 'Exame geral', '16 perguntas, com correção'),
    h('a', { class: 'card quick', href: '#erros' }, h('b', {}, 'Os teus erros'), h('span', { class: 'small' }, mistakes ? `${mistakes} por corrigir` : 'Nenhum por corrigir')),
  ]);
  [...grid.children].forEach((card, index) => {
    card.style.setProperty('--n', index);
    // A luz do contorno segue o cursor em todos os cartões ao mesmo tempo.
    card.dataset.card = '';
  });
  grid.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    [...grid.children].forEach((card) => {
      const { left, top } = card.getBoundingClientRect();
      card.style.setProperty('--x', `${event.clientX - left}px`);
      card.style.setProperty('--y', `${event.clientY - top}px`);
    });
  }, { passive: true });

  const first = !entered;
  entered = true;
  window.addEventListener('keydown', press);
  return [
    field.element,
    h('div', { class: `hub ${first ? 'opening' : ''} ${preference('atalhos') ? '' : 'no-keys'}` }, [
      h('header', { class: 'hub-top' }, [
        mark(),
        h('h1', { tabindex: -1 }, 'AlgoQuest'),
        h('p', {}, 'Um ponteiro ficou nulo. Volta a ligar as estruturas.'),
        h('button', { type: 'button', class: 'plain', onclick: () => options.showModal() }, 'Opções', key('Esc')),
      ]),
      h('main', {}, grid),
    ]),
    awards,
    options,
  ];
}
