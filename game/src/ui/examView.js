import bank from '../data/perguntas-aed.json';
import {
  answerText, grade, isCorrect, pickQuestions,
} from '../engine/exam';
import { h } from './dom';
import { saveAnswer, saveExam } from './progress';
import {
  answerField, lockAnswer, questionFilm, showVerdict,
} from './question';

/** Pergunta corrigida, fechada numa linha. A explicação e a animação só se criam ao abrir. */
function corrected(question, answer, right, number) {
  const body = h('div', { class: 'why' });
  const element = h('details', { class: right ? 'right' : 'wrong' }, [
    h('summary', {}, [
      h('span', { class: 'enunciado' }, `${number}. ${question.enunciado}`),
      right ? null : h('span', { class: 'fix' }, h('b', {}, 'Resposta certa: '), answerText(question, question.resposta)),
    ]),
    body,
  ]);
  element.addEventListener('toggle', () => {
    if (!element.open || body.childElementCount) return;
    const film = questionFilm(question);
    body.append(
      right ? '' : h('p', {}, h('b', {}, 'A tua resposta: '), answerText(question, answer)),
      h('p', {}, question.explicacao),
      film.element,
      h('p', { class: 'note' }, question.fonte),
    );
    film.play('solve');
  });
  return element;
}

/** Exame de um mundo, ou exame geral quando world é undefined. */
export function examView(world) {
  const questions = pickQuestions(bank.perguntas, world?.themes, world ? 8 : 16);
  const answers = questions.map(() => '');
  /** Perguntas já confirmadas: a resposta delas não muda. */
  const checked = questions.map(() => false);
  const id = world ? `exame-${world.id}` : 'exame-geral';
  const back = world ? `#mundo-${world.id}` : '#';
  const name = world ? `Exame de ${world.name}` : 'Exame geral';
  const main = h('main', { class: 'exam' });
  let at = 0;

  const results = () => {
    const marks = questions.map((question, index) => isCorrect(question, answers[index]));
    const correct = marks.filter(Boolean).length;
    const { points, passed } = grade(correct, questions.length);
    saveExam(id, points);
    questions.forEach((question, index) => {
      if (!checked[index]) saveAnswer(question, answers[index], marks[index], null);
    });
    const again = h('button', { type: 'button', class: 'main' }, 'Fazer outro exame');
    again.addEventListener('click', () => {
      const fresh = examView(world);
      document.querySelector('#app').replaceChildren(...fresh);
      window.scrollTo(0, 0);
      fresh[1].querySelector('h1').focus();
    });
    const title = h('h1', { tabindex: -1 }, `${points.toLocaleString('pt-PT')} em 16 valores`);
    const items = questions.map((question, index) => corrected(question, answers[index], marks[index], index + 1));
    // O exame como um array: cada casa é uma pergunta e abre a sua correção.
    const score = h('div', { class: 'score', role: 'group', 'aria-label': 'Perguntas do exame' }, marks.map((right, index) => h('button', {
      type: 'button',
      class: right ? 'right' : 'wrong',
      style: `--n:${index}`,
      'aria-label': `Pergunta ${index + 1}, ${right ? 'certa' : 'errada'}`,
      onclick: () => {
        items[index].open = true;
        items[index].querySelector('summary').focus({ preventScroll: true });
        items[index].scrollIntoView({ block: 'start' });
      },
    }, String(index + 1))));
    main.replaceChildren(
      h('section', { class: 'result' }, [
        title,
        score,
        h('p', {}, `Acertaste ${correct} de ${questions.length}. ${passed ? 'Passaste o mínimo de 35%.' : 'O mínimo do teste é 35%. Abre as que falhaste e tenta outra vez.'}${correct < questions.length ? ' As que falhaste voltam na revisão de amanhã.' : ''}`),
        h('div', { class: 'row' }, again, marks.includes(false) ? h('a', { class: 'plain', href: '#erros' }, 'Rever os teus erros') : null, world ? h('a', { class: 'plain', href: `#aula-${world.id}` }, 'Ler a explicação') : null, h('a', { class: 'plain', href: back }, 'Voltar')),
      ]),
      h('div', { class: 'review' }, [['Para rever', false], ['Certas', true]].map(([heading, kind]) => {
        const chosen = items.filter((item, index) => marks[index] === kind);
        return chosen.length ? h('section', {}, h('h2', {}, `${heading}: ${chosen.length}`), chosen) : null;
      })),
    );
    window.scrollTo(0, 0);
    title.focus();
  };

  const ask = () => {
    const question = questions[at];
    const last = at === questions.length - 1;
    const title = h('h1', { tabindex: -1, class: 'enunciado' }, question.enunciado);

    const number = at;
    const field = answerField(question, answers[at], (value) => { answers[number] = value; });
    const film = questionFilm(question);
    const verdict = h('div', { class: 'verdict', role: 'status' });
    const nextText = last ? 'Entregar exame' : 'Pergunta seguinte';
    const button = h('button', { class: 'main', type: 'submit' }, 'Confirmar resposta');
    const skip = h('button', { class: 'plain', type: 'button' }, last ? 'Entregar sem responder' : 'Saltar');
    const row = h('div', { class: 'row' }, [
      button,
      skip,
      at ? h('button', { class: 'plain', type: 'button', onclick: () => { at -= 1; ask(); } }, 'Anterior') : null,
    ]);
    const form = h('form', {}, [
      h('p', { class: 'note' }, `Pergunta ${at + 1} de ${questions.length}`), title, film.element, field, verdict, row,
    ]);

    const confirmed = () => {
      lockAnswer(field, question, answers[number]);
      showVerdict(verdict, question, isCorrect(question, answers[number]));
      skip.remove();
      button.textContent = nextText;
      // Correção, solução animada e botão ficam juntos, por cima das opções.
      film.element.after(verdict, row);
      film.play('solve');
    };
    let warned = false;
    const next = () => {
      const blank = answers.filter((answer, index) => !checked[index]).length;
      if (!last) {
        at += 1;
        ask();
      } else if (blank && !warned) {
        warned = true;
        verdict.append(h('p', { class: 'warning' }, `Tens ${blank === 1 ? '1 pergunta' : `${blank} perguntas`} por confirmar. Carrega outra vez para entregar assim.`));
      } else {
        // Uma resposta que não foi confirmada não conta.
        checked.forEach((done, index) => { if (!done) answers[index] = ''; });
        results();
      }
    };
    skip.addEventListener('click', next);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (checked[number]) {
        next();
        return;
      }
      if (String(answers[number]).trim() === '') {
        verdict.replaceChildren(h('p', {}, `Escolhe ou escreve uma resposta primeiro, ou carrega em "${skip.textContent}".`));
        return;
      }
      checked[number] = true;
      saveAnswer(question, answers[number], isCorrect(question, answers[number]), null);
      confirmed();
      button.focus({ preventScroll: true });
      const { top } = film.element.getBoundingClientRect();
      if (top < 0 || form.getBoundingClientRect().bottom > window.innerHeight) film.element.scrollIntoView();
    });
    if (checked[number]) confirmed();
    main.replaceChildren(form);
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  };

  ask();
  return [
    h('header', { class: 'top' }, h('a', { href: back }, world ? `Voltar a ${world.name}` : 'Voltar ao mapa'), h('span', { class: 'level-title' }, name)),
    main,
  ];
}
