import bank from '../data/perguntas-aed.json';
import {
  answerText, grade, isCorrect, pickQuestions,
} from '../engine/exam';
import { h, stars } from './dom';
import { saveStars } from './progress';

const HINTS = {
  sequencia: 'Escreve os valores por ordem, separados por vírgulas.',
  curta: 'Escreve um número ou uma expressão curta.',
};

/** Exame de um mundo, ou exame geral quando world é undefined. */
export function examView(world) {
  const questions = pickQuestions(bank.perguntas, world?.themes, world ? 8 : 16);
  const answers = questions.map(() => '');
  const id = world ? `exame-${world.id}` : 'exame-geral';
  const back = world ? `#mundo-${world.id}` : '#';
  const name = world ? `Exame de ${world.name}` : 'Exame geral';
  const main = h('main', { class: 'exam' });
  let at = 0;

  const results = () => {
    const marks = questions.map((question, index) => isCorrect(question, answers[index]));
    const correct = marks.filter(Boolean).length;
    const { points, passed, stars: earned } = grade(correct, questions.length);
    saveStars(id, earned);
    const again = h('button', { type: 'button', class: 'main' }, 'Fazer outro exame');
    again.addEventListener('click', () => {
      const fresh = examView(world);
      document.querySelector('#app').replaceChildren(...fresh);
      window.scrollTo(0, 0);
      fresh[1].querySelector('h1').focus();
    });
    const title = h('h1', { tabindex: -1 }, `${points.toLocaleString('pt-PT')} em 16 valores`);
    main.replaceChildren(
      h('section', { class: 'result' }, [
        title,
        stars(earned),
        h('p', {}, `Acertaste ${correct} de ${questions.length}. ${passed ? 'Passaste o mínimo de 35%.' : 'O mínimo do teste é 35%. Revê as respostas em baixo e tenta outra vez.'}`),
        h('div', { class: 'row' }, again, h('a', { class: 'plain', href: back }, 'Voltar')),
      ]),
      h('ol', { class: 'review' }, questions.map((question, index) => h('li', { class: marks[index] ? 'right' : 'wrong' }, [
        h('p', { class: 'enunciado' }, question.enunciado),
        h('p', {}, h('b', {}, marks[index] ? 'Certa: ' : 'A tua resposta: '), answerText(question, answers[index])),
        marks[index] ? null : h('p', {}, h('b', {}, 'Resposta certa: '), answerText(question, question.resposta)),
        h('p', {}, question.explicacao),
        h('p', { class: 'note' }, question.fonte),
      ]))),
    );
    window.scrollTo(0, 0);
    title.focus();
  };

  const ask = () => {
    const question = questions[at];
    const last = at === questions.length - 1;
    const title = h('h1', { tabindex: -1, class: 'enunciado' }, question.enunciado);

    const field = question.tipo === 'escolha'
      ? h('fieldset', {}, h('legend', { class: 'hidden' }, 'Opções'), question.opcoes.map((option, index) => h('label', { class: 'option' }, [
        h('input', {
          type: 'radio', name: 'resposta', id: `opcao-${index}`, checked: answers[at] === index, onchange: () => { answers[at] = index; },
        }),
        h('span', {}, option),
      ])))
      : h('label', { class: 'written' }, HINTS[question.tipo], h('input', {
        type: 'text', id: 'resposta', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value: answers[at], oninput: (event) => { answers[at] = event.target.value; },
      }));

    const blank = () => answers.filter((answer) => answer === '').length;
    const form = h('form', {}, [
      h('p', { class: 'note' }, `Pergunta ${at + 1} de ${questions.length}`),
      title,
      field,
      h('div', { class: 'row' }, [
        h('button', { class: 'main', type: 'submit' }, last ? 'Entregar exame' : 'Pergunta seguinte'),
        at ? h('button', { class: 'plain', type: 'button', onclick: () => { at -= 1; ask(); } }, 'Anterior') : null,
      ]),
    ]);
    const warning = h('p', { class: 'feedback miss', role: 'status' });
    form.append(warning);
    let warned = false;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!last) {
        at += 1;
        ask();
      } else if (blank() && !warned) {
        warned = true;
        warning.textContent = `Tens ${blank() === 1 ? '1 pergunta' : `${blank()} perguntas`} por responder. Carrega outra vez para entregar assim.`;
      } else {
        results();
      }
    });
    main.replaceChildren(form);
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  ask();
  return [
    h('header', { class: 'top' }, h('a', { href: back }, world ? `Voltar a ${world.name}` : 'Voltar ao painel'), h('span', { class: 'level-title' }, name)),
    main,
  ];
}
