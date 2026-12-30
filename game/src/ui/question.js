import { answerText, isCorrect, pickQuestions } from '../engine/exam';
import { filmPlayer } from '../anim/player';
import { filmOf } from '../anim/scenes';
import { h } from './dom';
import { saveAnswer } from './progress';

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

/** Fecha a resposta e marca as opções: a certa e, se for outra, a que foi escolhida. */
export function lockAnswer(field, question, answer) {
  const right = isCorrect(question, answer);
  field.querySelectorAll('input').forEach((input) => { input.disabled = true; });
  if (question.tipo !== 'escolha') {
    field.classList.add(right ? 'is-right' : 'is-wrong');
    return;
  }
  field.querySelectorAll('.option').forEach((option, index) => {
    const good = index === question.resposta;
    if (!good && index !== answer) return;
    option.classList.add(good ? 'is-right' : 'is-wrong');
    let text = good ? 'Resposta certa' : 'A tua resposta';
    if (good && right) text = 'A tua resposta, certa';
    option.append(h('span', { class: 'mark' }, text));
  });
}

/** Diz se a resposta está certa e porquê. */
export function showVerdict(verdict, question, right, ...more) {
  verdict.classList.add(right ? 'hit' : 'miss');
  verdict.replaceChildren(
    h('p', { class: 'answer' }, right ? 'Certo!' : `Errado. A resposta é: ${answerText(question, question.resposta)}`),
    h('p', {}, question.explicacao),
    ...more,
  );
}

/** Antes de ver as opções, explicar por palavras próprias. Resolve com o texto, que pode ficar vazio. */
function ownWords(parent, question) {
  return new Promise((resolve) => {
    const title = h('h2', { tabindex: -1 }, question.enunciado);
    const text = h('textarea', { id: 'palavras', rows: 3 });
    const button = h('button', { class: 'main', type: 'submit' }, 'Ver as opções');
    const form = h('form', { class: 'question' }, title, questionFilm(question).element, h('label', { class: 'written' }, 'Responde primeiro por palavras tuas, como no teste. Só tu vês este texto.', text), h('div', { class: 'row' }, button));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      resolve(text.value.trim());
    });
    parent.replaceChildren(form);
    title.focus({ preventScroll: true });
  });
}

const CALIBRATION = {
  sureWrong: 'Tinhas a certeza. Lê bem a explicação: esta pergunta é a primeira da revisão de amanhã.',
  luck: 'Acertaste com dúvidas, por isso volta na revisão para confirmar.',
};

/**
 * Uma pergunta com correção imediata, em que se diz se há certeza.
 * Com `explain`, pede primeiro a resposta por palavras próprias.
 * Guarda a resposta. Resolve com { right, sure } quando se avança.
 */
export async function askQuestion(parent, original, nextText, { explain = false, onAnswer = () => {} } = {}) {
  const words = explain ? await ownWords(parent, original) : '';
  const [question] = pickQuestions([original], undefined, 1);
  let answer = '';
  return new Promise((resolve) => {
    const label = h('span', { class: 'note' }, 'Responder:');
    const verdict = h('div', { class: 'verdict', role: 'status' });
    const button = h('button', { class: 'main', type: 'submit', value: 'sim' }, 'Tenho a certeza');
    const doubt = h('button', { class: 'plain', type: 'submit', value: 'nao' }, 'Tenho dúvidas');
    const field = answerField(question, '', (value) => { answer = value; });
    const title = h('h2', { tabindex: -1 }, question.enunciado);
    const film = questionFilm(question);
    const form = h('form', { class: 'question' }, title, film.element, words ? h('p', { class: 'words' }, h('b', {}, 'Escreveste: '), words) : null, field, verdict, h('div', { class: 'row' }, label, button, doubt));
    let right = null;
    let sure = null;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (right !== null) {
        resolve({ right, sure });
        return;
      }
      if (answer === '') {
        verdict.replaceChildren(h('p', {}, 'Escolhe ou escreve uma resposta primeiro.'));
        return;
      }
      right = isCorrect(question, answer);
      sure = !(event.submitter && event.submitter.value === 'nao');
      saveAnswer(question, answer, right, sure);
      onAnswer({ right, sure });
      film.play('solve');
      showVerdict(
        verdict,
        question,
        right,
        ...(words ? [h('p', { class: 'words' }, h('b', {}, 'Compara com o que escreveste: '), words)] : []),
        ...(right === sure ? [] : [h('p', { class: 'note' }, right ? CALIBRATION.luck : CALIBRATION.sureWrong)]),
        h('p', { class: 'note' }, `Tema: ${question.tema}`),
      );
      lockAnswer(field, question, answer);
      form.querySelectorAll(':scope > .words').forEach((item) => item.remove());
      [label, doubt].forEach((item) => item.remove());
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
