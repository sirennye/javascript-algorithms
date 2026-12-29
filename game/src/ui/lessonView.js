import bank from '../data/perguntas-aed.json';
import { LESSONS, lessonId } from '../data/aulas';
import { EXPLAIN } from '../data/explicar';
import { filmPlayer } from '../anim/player';
import { filmOf } from '../anim/scenes';
import { coverOf } from '../anim/scenes/covers';
import { codePanel } from './board';
import { h } from './dom';
import { saveCard, saveSeen } from './progress';
import { askQuestion } from './question';

const questions = [...bank.perguntas, ...Object.values(EXPLAIN).flat()];

function picture({ film, cover }) {
  if (!film && !cover) return null;
  const player = film ? filmPlayer(filmOf(film)) : filmPlayer(coverOf(cover), { cover: true });
  player.play('solve');
  return player.element;
}

const table = ([head, ...rows]) => h('div', { class: 'table', tabindex: 0 }, h('table', {}, [
  h('thead', {}, h('tr', {}, head.map((text) => h('th', { scope: 'col' }, text)))),
  h('tbody', {}, rows.map(([first, ...rest]) => h('tr', {}, h('th', { scope: 'row' }, first), ...rest.map((text) => h('td', {}, text))))),
]));

/** Explicação de um tema: ideia, partes com animação, erros comuns e perguntas para responder de memória. */
export function lessonView(world) {
  const lesson = LESSONS[world.id];
  const recall = h('div', { class: 'recall' });
  const next = world.levels[0]
    ? h('a', { class: 'main', href: `#nivel-${world.levels[0].id}` }, `Praticar: ${world.levels[0].title}`)
    : h('a', { class: 'main', href: `#exame-${world.id}` }, `Fazer o exame de ${world.name}`);

  const ask = async () => {
    let right = 0;
    for (let at = 0; at < lesson.check.length; at += 1) {
      const question = questions.find(({ id }) => id === lesson.check[at]);
      const answer = await askQuestion(recall, question, at < lesson.check.length - 1 ? 'Seguinte' : 'Acabar');
      saveCard(question.id, answer.right, answer.sure);
      if (answer.right) right += 1;
    }
    saveSeen(lessonId(world.id));
    const missed = right < lesson.check.length;
    recall.replaceChildren(
      h('p', {}, missed ? 'O que falhaste volta na revisão de amanhã. Podes reler a parte que te faltou.' : 'Ficou. Agora faz tu.'),
      h('div', { class: 'row' }, next),
    );
    next.focus({ preventScroll: true });
  };
  recall.append(h('button', { type: 'button', class: 'main', onclick: ask }, lesson.check.length > 1 ? `Responder a ${lesson.check.length} perguntas` : 'Responder a uma pergunta'));

  return [
    h('header', { class: 'top' }, h('a', { href: `#mundo-${world.id}` }, `Voltar a ${world.name}`), h('span', { class: 'level-title' }, 'Explicação')),
    h('main', { class: 'lesson' }, [
      h('h1', { tabindex: -1 }, world.name),
      h('p', { class: 'idea' }, lesson.idea),
      ...lesson.parts.map((part) => {
        const shown = picture(part);
        const code = part.code && codePanel(...part.code).element;
        const extra = part.table && table(part.table);
        // A animação fica ao lado do texto. Sem ela, vai para lá o código ou a tabela.
        const side = shown || code || extra;
        return h('section', { class: side ? 'part' : 'part plain-part' }, [
          h('div', { class: 'part-text' }, [
            h('h2', {}, part.title),
            ...part.text.map((text) => h('p', {}, text)),
            shown && code ? code : null,
            side !== extra && extra ? extra : null,
          ]),
          side ? h('div', { class: 'part-side' }, side) : null,
        ]);
      }),
      h('section', { class: 'traps' }, h('h2', {}, 'Erros que custam pontos'), h('ul', {}, lesson.traps.map((text) => h('li', {}, text)))),
      h('section', { class: 'check' }, h('h2', {}, 'Agora sem voltar acima'), h('p', {}, 'Tentar lembrar, mesmo que falhes, fixa mais do que reler.'), recall),
    ]),
  ];
}
