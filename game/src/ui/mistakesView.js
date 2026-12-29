import bank from '../data/perguntas-aed.json';
import { ERRORS } from '../data/erros';
import { EXPLAIN } from '../data/explicar';
import { answerText } from '../engine/exam';
import { commonErrors } from '../engine/study';
import { filmPlayer } from '../anim/player';
import { filmOf } from '../anim/scenes';
import { h } from './dom';
import { study } from './progress';

const questions = new Map([...bank.perguntas, ...Object.values(EXPLAIN).flat()].map((item) => [item.id, item]));
const times = (count) => (count === 1 ? '1 vez' : `${count} vezes`);

/** O que se respondeu das últimas vezes. A resposta certa só aparece com `solved`. */
export function lastMistakes(kind, solved) {
  const examples = study().errors[kind].last;
  return h('div', { class: 'yours' }, [
    h('h2', {}, examples.length > 1 ? 'As últimas vezes' : 'O que aconteceu'),
    ...examples.map(({ id, given, text }) => {
      const question = questions.get(id);
      if (!question) return h('p', {}, text);
      return h('div', { class: 'example' }, [
        h('p', {}, question.enunciado),
        h('p', { class: 'given' }, h('b', {}, 'Respondeste: '), given),
        solved ? h('p', { class: 'expected' }, h('b', {}, 'A resposta é: '), answerText(question, question.resposta)) : null,
        solved ? h('p', {}, question.explicacao) : null,
      ]);
    }),
  ]);
}

/** Explicação de um tipo de erro: o que se confunde, como evitar e a animação. */
export function mistakeText(kind) {
  const { why, fix, film } = ERRORS[kind];
  const player = filmPlayer(filmOf(film));
  player.play('solve');
  return [
    h('div', {}, h('h2', {}, 'Porque acontece'), h('p', {}, why)),
    h('div', {}, h('h2', {}, 'Como evitar'), h('p', {}, fix)),
    player.element,
  ];
}

export const openMistakes = () => commonErrors(study()).filter(({ kind, fixed }) => ERRORS[kind] && !fixed);

function row({ kind, count, fixed }) {
  const { name, world } = ERRORS[kind];
  const body = h('div', { class: 'mistake' });
  const element = h('details', {}, h('summary', {}, h('b', {}, name), h('span', { class: 'note' }, times(count)), h('span', { class: `badge ${fixed ? 'dominado' : 'visto'}` }, fixed ? 'Corrigido' : 'Por corrigir')), body);
  // A animação só se cria ao abrir.
  element.addEventListener('toggle', () => {
    if (!element.open || body.childElementCount) return;
    body.append(lastMistakes(kind, true), ...mistakeText(kind), h('p', {}, h('a', { href: `#aula-${world}` }, 'Ler a explicação do tema')));
  });
  return element;
}

/** Os erros mais comuns, com a explicação de cada um. */
export function mistakesView() {
  const errors = commonErrors(study()).filter(({ kind }) => ERRORS[kind]);
  const open = openMistakes().length;
  let intro = 'Ainda não há erros guardados. Quando falhares num nível, num exame ou a montar código, o erro aparece aqui explicado.';
  if (errors.length) intro = 'Do mais comum para o menos comum. Um erro fica corrigido quando acertas com certeza em dois dias diferentes.';
  return [
    h('header', { class: 'top' }, h('a', { href: '#' }, 'Voltar ao mapa')),
    h('main', { class: 'world-page' }, [
      h('h1', { tabindex: -1 }, 'Os teus erros'),
      h('p', { class: 'help' }, intro),
      h('div', { class: 'row', style: 'margin-top: 20px' }, open
        ? h('a', { class: 'main', href: '#rever-erros' }, open > 1 ? `Rever os ${Math.min(open, 3)} mais comuns` : 'Rever este erro')
        : h('a', { class: 'main', href: '#treino' }, 'Fazer um treino misturado')),
      h('div', { class: 'mistakes' }, errors.map(row)),
      h('p', { class: 'note' }, 'Fica guardado só neste navegador.'),
    ]),
  ];
}
