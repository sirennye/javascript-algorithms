import { answerText, isCorrect, pickQuestions } from '../engine/exam';
import { filmPlayer } from '../anim/player';
import { filmOf } from '../anim/scenes';
import { h } from './dom';

const HINTS = {
  sequencia: 'Escreve os valores por ordem, separados por vírgulas.',
  curta: 'Escreve um número ou uma expressão curta.',
};

/** Campo de resposta de uma pergunta do banco: opções ou texto. */
export function answerField(question, value, onAnswer) {
  if (question.tipo === 'escolha') {
    return h('fieldset', {}, h('legend', { class: 'hidden' }, 'Opções'), question.opcoes.map((option, index) => h('label', { class: 'option', style: `--n:${index}` }, [
      h('input', {
        type: 'radio', name: 'resposta', id: `opcao-${index}`, checked: value === index, onchange: () => onAnswer(index),
      }),
      h('span', {}, option),
    ])));
  }
  return h('label', { class: 'written' }, HINTS[question.tipo], h('input', {
    type: 'text', id: 'resposta', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', value, oninput: (event) => onAnswer(event.target.value),
  }));
}

/** Animação da pergunta, já a mostrar a parte que não revela a resposta. */
export function questionFilm({ id }) {
  const film = filmPlayer(filmOf(id));
  film.play('ask');
  return film;
}

/** Uma pergunta com correção imediata. Resolve com true ou false quando se avança. */
export function askQuestion(parent, original, nextText) {
  const [question] = pickQuestions([original], undefined, 1);
  let answer = '';
  return new Promise((resolve) => {
    const verdict = h('div', { class: 'verdict', role: 'status' });
    const button = h('button', { class: 'main', type: 'submit' }, 'Responder');
    const field = answerField(question, '', (value) => { answer = value; });
    const title = h('h2', { tabindex: -1 }, question.enunciado);
    const film = questionFilm(question);
    const form = h('form', { class: 'question' }, title, film.element, field, verdict, h('div', { class: 'row' }, button));
    let right = null;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (right !== null) {
        resolve(right);
        return;
      }
      if (answer === '') {
        verdict.replaceChildren(h('p', {}, 'Escolhe ou escreve uma resposta primeiro.'));
        return;
      }
      right = isCorrect(question, answer);
      film.play('solve');
      verdict.className = `verdict ${right ? 'hit' : 'miss'}`;
      verdict.replaceChildren(
        h('p', {}, h('b', {}, right ? 'Certo.' : `A resposta é: ${answerText(question, question.resposta)}`)),
        h('p', {}, question.explicacao),
      );
      field.querySelectorAll('input').forEach((input) => { input.disabled = true; });
      if (field.matches('input')) field.disabled = true;
      button.textContent = nextText;
      // Veredito, solução animada e botão ficam juntos, sem ter de procurar por baixo das opções.
      film.element.after(verdict, button.parentElement);
      button.focus({ preventScroll: true });
      const { top } = film.element.getBoundingClientRect();
      if (top < 0 || form.getBoundingClientRect().bottom > window.innerHeight) film.element.scrollIntoView();
    });
    parent.replaceChildren(form);
    title.focus({ preventScroll: true });
  });
}
