import './style.css';
import './y2k.css';
import { WORLDS, STUDY_LEVELS, findLevel } from './worlds';
import { getBoard } from './scene/board';
import { lessonId } from './data/aulas';
import { STATUS_NAMES } from './engine/study';
import { badge, h } from './ui/dom';
import { logo } from './ui/logo';
import { filmPlayer } from './anim/player';
import { coverOf } from './anim/scenes/covers';
import { examStatus, status, study } from './ui/progress';
import { examView } from './ui/examView';
import { lessonView } from './ui/lessonView';
import { studyView } from './ui/studyView';
import { mistakesView, openMistakes } from './ui/mistakesView';
import {
  mistakesReview, mixedView, reviewView, todayQueue,
} from './ui/reviewView';

const app = document.querySelector('#app');

const LESSON_COVERS = { 2: 'pesquisa-binaria', 3: 'corrida', 6: 'percursos' };

const statuses = (world) => [...world.levels.map(({ id }) => status(id)), examStatus(`exame-${world.id}`)];

/** A entrada completa só acontece uma vez por visita. */
let entered = false;

/** Primeiro nível que ainda não foi praticado, pela ordem das aulas. */
function nextLevel() {
  return STUDY_LEVELS.find(({ id }) => ['novo', 'visto'].includes(status(id)))
    || STUDY_LEVELS.find(({ id }) => status(id) !== 'dominado');
}

function homeView() {
  const view = h('nav', { class: 'view stage3d', 'aria-label': 'Temas do teste' });
  const slot = h('div', { class: 'map' });
  const first = !entered;
  entered = true;
  const next = nextLevel();
  const started = STUDY_LEVELS.some(({ id }) => status(id) !== 'novo');
  const nextText = next && `${started ? 'Continuar' : 'Começar'}: ${next.title}`;
  const due = todayQueue().length;
  const mistakes = openMistakes().length;
  const links = WORLDS.map((world) => {
    const done = statuses(world);
    const count = done.filter((item) => item === 'dominado').length;
    return h('a', { class: 'spot chip', href: `#mundo-${world.id}`, 'aria-label': `${world.name}: ${count} de ${done.length} dominados${world.levels.length ? '' : ', com explicação e exame'}` }, h('span', {}, world.name));
  });

  const build = (board) => {
    const shape = slot.clientWidth / slot.clientHeight;
    let columns = shape > 1.5 ? 4 : 3;
    if (shape < 0.95) columns = 2;
    const wide = columns > 2;
    const [stepX, stepZ] = [4.1, wide ? 3 : 2.7];
    const rows = Math.ceil(WORLDS.length / columns);
    const place = (index) => {
      const row = Math.floor(index / columns);
      const inRow = Math.min(columns, WORLDS.length - row * columns);
      return [((index % columns) - (inRow - 1) / 2) * stepX, (row - (rows - 1) / 2) * stepZ];
    };
    board.mount(view);
    board.slot = slot;
    WORLDS.forEach((world, index) => {
      const [x, z] = place(index);
      board.chip({
        x,
        z,
        width: 3.3,
        depth: 1.8,
        name: world.chip,
        size: 74,
        leds: statuses(world),
        tag: world.levels.length ? undefined : 'aula e exame',
        link: links[index],
        landing: first ? 1500 + index * 190 : undefined,
      });
      if (!index) return;
      // Pistas de tema em tema, pela ordem das aulas. Ficam douradas quando o anterior está dominado.
      const [px, pz] = place(index - 1);
      const lit = statuses(WORLDS[index - 1]).every((item) => item === 'dominado');
      const bend = z - 1.42;
      [-0.36, 0, 0.36].forEach((off) => board.trace(pz === z
        ? [[px + 1.6, z + off], [x - 1.6, z + off]]
        : [[px + off, pz + 1], [px + off, bend + off / 2], [x + off, bend + off / 2], [x + off, z - 1]], lit ? '#d2f24a' : '#3f6bff'));
    });
    const x = ((columns - 1) * stepX) / 2 + 1.75;
    const z = ((rows - 1) * stepZ) / 2 + 1.1;
    const box = { x: [-x, x], y: [0, 0.6], z: [-z, z] };
    const room = wide ? { x: [-x - 2.4, x + 1.3], y: box.y, z: [-z - 1.4, z + 1.2] } : { ...box, z: [-z - 1.2, z] };
    board.frame(room, wide ? 0.98 : 1.7);
    board.station(box);
    if (!first) return;
    board.flyIn({
      from: [-x - 7, 1.1, z + 2.5], over: [-x * 0.5, 3.2, z + 9], look: [x * 0.4, 0.8, -z - 3],
    });
  };
  getBoard().then((board) => { if (view.isConnected) build(board); });

  const lights = WORLDS.flatMap(statuses);
  const lit = lights.filter((state) => ['praticado', 'dominado'].includes(state)).length;

  return [h('main', { class: first ? 'home opening' : 'home' }, [
    h('div', { class: 'sky', 'aria-hidden': 'true' }, h('i'), h('i')),
    h('div', { class: 'intro' }, [
      logo(),
      h('p', {}, 'Um ponteiro ficou nulo e os dados perderam-se na memória. Executa tu os algoritmos e volta a ligar cada estrutura.'),
      h('div', { class: 'row' }, [
        due ? h('a', { class: 'main', href: '#revisao' }, `Revisão do dia: ${due} para rever`) : null,
        next ? h('a', { class: due ? 'plain' : 'main', href: `#nivel-${next.id}` }, nextText) : null,
        h('a', { class: 'plain', href: '#treino' }, 'Treino misturado'),
        h('a', { class: 'plain', href: '#exame-geral' }, 'Exame geral'),
        mistakes ? h('a', { class: 'plain', href: '#erros' }, `Os teus erros: ${mistakes}`) : null,
      ]),
      h('div', { class: 'power' }, [
        h('p', {}, h('b', {}, `${lit} de ${lights.length} luzes acesas`)),
        h('div', { class: 'beads', 'aria-hidden': 'true' }, lights.map((state) => h('i', { class: state }))),
        h('p', { class: 'note' }, 'Cada luz é um nível ou exame. Acende-se quando o praticas.'),
      ]),
      h('ul', { class: 'legend' }, Object.keys(STATUS_NAMES).map((key) => h('li', {}, badge(key)))),
    ]),
    view,
    slot,
  ])];
}

function worldView(world) {
  let order = -1;
  const item = (href, title, summary, state, cover, extra) => {
    // O desenho anima ao aparecer e outra vez ao passar o rato ou chegar com o teclado.
    const player = filmPlayer(coverOf(cover), { cover: true });
    player.play('solve');
    const replay = () => player.play('solve');
    order += 1;
    return h('li', { style: `--n:${order}` }, h(
      'a',
      { href, onpointerenter: replay, onfocus: replay },
      player.element,
      h('span', { class: 'item-title' }, title),
      badge(state),
      h('span', { class: 'item-text' }, summary),
      extra ? h('span', { class: 'item-text note' }, extra) : null,
    ));
  };
  let about = 'Os níveis deste tema ainda não existem, mas tens a explicação e o exame.';
  if (world.levels.length) {
    about = 'Um nível fica dominado quando o fazes sem pistas em dois dias diferentes.';
  }
  const examId = `exame-${world.id}`;
  const best = study().exams[examId];
  return [
    h('header', { class: 'top' }, h('a', { href: '#' }, 'Voltar ao mapa')),
    h('main', { class: 'world-page' }, [
      h('h1', { tabindex: -1 }, world.name),
      h('p', { class: 'help' }, `${world.weeks} das aulas. ${about}`),
      h('ul', { class: 'items' }, [
        item(`#${lessonId(world.id)}`, 'Explicação', 'A matéria do tema em poucos passos, com animações, e no fim perguntas para responderes de memória.', status(lessonId(world.id)), LESSON_COVERS[world.id] || examId),
        ...world.levels.map((level) => item(`#nivel-${level.id}`, level.title, level.summary, status(level.id), level.id)),
        item(`#${examId}`, 'Modo exame', 'Perguntas ao estilo das fichas PL. Vês as soluções no fim.', examStatus(examId), 'exame', best === undefined ? null : `Melhor nota: ${best.toLocaleString('pt-PT')} em 16 valores`),
      ]),
    ]),
  ];
}

function route() {
  const { hash } = window.location;
  if (hash === '#revisao') return reviewView();
  if (hash === '#treino') return mixedView();
  if (hash === '#erros') return mistakesView();
  if (hash === '#rever-erros') return mistakesReview();
  const [, kind, id] = hash.match(/^#(mundo|aula|nivel|exame)-(.+)$/) || [];
  const world = WORLDS.find((item) => String(item.id) === id);
  if (kind === 'exame' && id === 'geral') return examView();
  if (kind === 'exame' && world) return examView(world);
  if (kind === 'aula' && world) return lessonView(world);
  if (kind === 'mundo' && world) return worldView(world);
  const found = kind === 'nivel' && findLevel(id);
  if (!found) return homeView();
  return studyView(found);
}

async function show(moveFocus) {
  app.replaceChildren(...route());
  window.scrollTo(0, 0);
  if (moveFocus) app.querySelector('h1').focus({ preventScroll: true });
  // Ao sair de um nível, a cena para: nada continua a correr fora do ecrã.
  const board = await getBoard();
  if (!board.element.isConnected) board.clear();
}

window.addEventListener('hashchange', () => show(true));
show(false);
