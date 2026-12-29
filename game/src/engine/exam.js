/** Escolha e correção das perguntas do modo exame. */

export function shuffle(list, random = Math.random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Sorteia perguntas e baralha as opções, guardando o novo índice da certa. */
export function pickQuestions(bank, themes, amount, random = Math.random) {
  const pool = themes ? bank.filter((question) => themes.includes(question.tema)) : bank;
  return shuffle(pool, random).slice(0, amount).map((question) => {
    if (question.tipo !== 'escolha') return question;
    const order = shuffle(question.opcoes.map((_, index) => index), random);
    return {
      ...question,
      opcoes: order.map((index) => question.opcoes[index]),
      resposta: order.indexOf(question.resposta),
    };
  });
}

const clean = (text) => String(text).trim().toUpperCase()
  .replace(/[−–]/g, '-')
  .replace(/INFINITO|INF|OO/g, '∞');

function parseSequence(text, expectsLetters) {
  const value = clean(text).replace(/->|→/g, ' ');
  const parts = value.split(/[\s,;[\](){}]+/).filter(Boolean);
  // "ACBDE" vale o mesmo que "A, C, B, D, E".
  return expectsLetters && parts.length === 1 ? [...parts[0]] : parts;
}

function parseQuantity(text) {
  const match = clean(text).replace(',', '.').match(/^(-?\d+(?:\.\d+)?)\s*([A-Z%]*)$/);
  return match && { number: Number(match[1]), unit: match[2] };
}

export function isCorrect(question, answer) {
  if (answer === undefined || answer === null || answer === '') return false;
  if (question.tipo === 'escolha') return answer === question.resposta;

  if (question.tipo === 'sequencia') {
    const expected = question.resposta.map(clean);
    const given = parseSequence(answer, expected.every((item) => /^[A-Z]$/.test(item)));
    return given.length === expected.length
      && given.every((item, index) => item === expected[index]);
  }

  const expected = parseQuantity(question.resposta);
  const given = parseQuantity(answer);
  if (!expected || !given) return clean(answer) === clean(question.resposta);
  if (expected.unit === '%' && !given.unit && given.number === expected.number / 100) return true;
  const sameUnit = !given.unit || !expected.unit || given.unit[0] === expected.unit[0];
  return sameUnit && given.number === expected.number;
}

export function answerText(question, answer) {
  if (answer === undefined || answer === null || answer === '') return 'Sem resposta';
  if (question.tipo === 'escolha') return question.opcoes[answer];
  return Array.isArray(answer) ? answer.join(', ') : String(answer);
}

/** Nota na escala do teste: 16 valores, com mínimo de 35%. */
export function grade(correct, total) {
  const ratio = total ? correct / total : 0;
  let stars = 0;
  if (ratio >= 0.35) stars = 1;
  if (ratio >= 0.7) stars = 2;
  if (ratio >= 0.9) stars = 3;
  return { points: Math.round(ratio * 160) / 10, passed: ratio >= 0.35, stars };
}
