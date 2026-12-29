import './style.css';
import { WORLDS, findLevel } from './worlds';
import { h, stars, starsText } from './ui/dom';
import { starsOf } from './ui/progress';
import { tileSvg } from './ui/motifs';
import { levelView } from './ui/levelView';
import { examView } from './ui/examView';

const app = document.querySelector('#app');

const goals = (world) => [...world.levels.map(({ id }) => id), `exame-${world.id}`];
const painted = (world) => {
  const ids = goals(world);
  return ids.reduce((sum, id) => sum + starsOf(id), 0) / (ids.length * 3);
};

function homeView() {
  const total = WORLDS.flatMap(goals).reduce((sum, id) => sum + starsOf(id), 0);
  const max = WORLDS.flatMap(goals).length * 3;
  return [h('main', { class: 'home' }, [
    h('div', { class: 'intro' }, [
      h('h1', { tabindex: -1 }, 'Próximo passo'),
      h('p', {}, 'Treina para o teste de AED a executar os algoritmos à mão. Cada estrela pinta mais um pouco do painel.'),
      h('div', { class: 'row' }, [
        h('a', { class: 'main', href: '#mundo-2' }, 'Começar pela recursão'),
        h('a', { class: 'plain', href: '#exame-geral' }, 'Fazer o exame geral'),
      ]),
      h('p', { class: 'note' }, `${total} de ${max} estrelas no painel. Exame geral: ${starsText(starsOf('exame-geral'))}.`),
    ]),
    h('nav', { class: 'panel', 'aria-label': 'Mundos' }, WORLDS.map((world) => {
      const link = h('a', { class: 'world', href: `#mundo-${world.id}` });
      const amount = painted(world);
      link.innerHTML = tileSvg(world.id, amount);
      link.append(
        h('span', { class: 'world-name' }, world.name),
        h('span', { class: 'world-info' }, world.levels.length ? `${world.levels.length} níveis e exame` : 'Só exame'),
      );
      return link;
    })),
  ])];
}

function worldView(world) {
  const tile = h('div', { class: 'world-tile' });
  tile.innerHTML = tileSvg(world.id, painted(world));
  const item = (href, title, summary, id) => h('li', {}, h(
    'a',
    { href },
    h('span', { class: 'item-title' }, title),
    stars(starsOf(id)),
    h('span', { class: 'item-text' }, summary),
  ));
  return [
    h('header', { class: 'top' }, h('a', { href: '#' }, 'Voltar ao painel')),
    h('main', { class: 'world-page' }, [
      tile,
      h('div', {}, [
        h('h1', { tabindex: -1 }, world.name),
        h('p', { class: 'help' }, world.levels.length
          ? `${world.weeks} das aulas.`
          : `${world.weeks} das aulas. Os níveis deste mundo ainda não existem, mas já podes treinar com o exame.`),
        h('ul', { class: 'items' }, [
          ...world.levels.map((level) => item(`#nivel-${level.id}`, level.title, level.summary, level.id)),
          item(`#exame-${world.id}`, 'Modo exame', 'Perguntas ao estilo das fichas PL. Vês as soluções no fim.', `exame-${world.id}`),
        ]),
      ]),
    ]),
  ];
}

function route() {
  const [, kind, id] = window.location.hash.match(/^#(mundo|nivel|exame)-(.+)$/) || [];
  const world = WORLDS.find((item) => String(item.id) === id);
  if (kind === 'exame' && id === 'geral') return examView();
  if (kind === 'exame' && world) return examView(world);
  if (kind === 'mundo' && world) return worldView(world);
  const found = kind === 'nivel' && findLevel(id);
  return found ? levelView(found) : homeView();
}

function show(moveFocus) {
  app.replaceChildren(...route());
  window.scrollTo(0, 0);
  if (moveFocus) app.querySelector('h1').focus({ preventScroll: true });
}

window.addEventListener('hashchange', () => show(true));
show(false);
