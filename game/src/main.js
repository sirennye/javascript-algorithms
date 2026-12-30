import './style.css';
import './hub.css';
import { WORLDS, findLevel } from './worlds';
import { getBoard } from './scene/board';
import { lessonId } from './data/aulas';
import { badge, h } from './ui/dom';
import { filmPlayer } from './anim/player';
import { coverOf } from './anim/scenes/covers';
import { examStatus, status, study } from './ui/progress';
import { dailyView } from './ui/dailyView';
import { examView } from './ui/examView';
import { homeView } from './ui/homeView';
import { lessonView } from './ui/lessonView';
import { studyView } from './ui/studyView';
import { mistakesView } from './ui/mistakesView';
import { mistakesReview, mixedView, reviewView } from './ui/reviewView';

const app = document.querySelector('#app');

const LESSON_COVERS = { 2: 'pesquisa-binaria', 3: 'corrida', 6: 'percursos' };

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
        item(`#${examId}`, 'Modo exame', 'Perguntas ao estilo das fichas PL. Confirmas cada resposta e vês logo a correção.', examStatus(examId), 'exame', best === undefined ? null : `Melhor nota: ${best.toLocaleString('pt-PT')} em 16 valores`),
      ]),
    ]),
  ];
}

function route() {
  const { hash } = window.location;
  if (hash === '#revisao') return reviewView();
  if (hash === '#desafio') return dailyView();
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
