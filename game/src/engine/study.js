import { shuffle } from './exam';

/**
 * Sistema de estudo: domínio por tema e revisão espaçada. São funções puras sobre
 * state = { skills: { id: { seen, practiced, days, due } }, cards: { id: { step, due } }, exams: { id: pontos },
 * errors: { tipo: { count, last, day, days, due } } }.
 * Os dias são texto 'AAAA-MM-DD'.
 */
export const GAPS = [1, 3, 7, 14];
export const MASTERY_DAYS = 2;
export const STATUS_NAMES = {
  novo: 'Por ver', visto: 'Visto', praticado: 'Praticado', dominado: 'Dominado',
};

export const emptyState = () => ({
  skills: {}, cards: {}, exams: {}, errors: {},
});

export function dayText(date = new Date()) {
  const two = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function addDays(day, amount) {
  const [year, month, date] = day.split('-').map(Number);
  return dayText(new Date(year, month - 1, date + amount));
}

const skillOf = (state, id) => state.skills[id] || {
  seen: false, practiced: false, days: [], due: null,
};

export function statusOf(state, id) {
  const { seen, practiced, days } = skillOf(state, id);
  if (days.length >= MASTERY_DAYS) return 'dominado';
  if (practiced || days.length) return 'praticado';
  return seen ? 'visto' : 'novo';
}

export const daysWon = (state, id) => skillOf(state, id).days.length;

const withSkill = (state, id, change) => ({
  ...state, skills: { ...state.skills, [id]: { ...skillOf(state, id), ...change } },
});

export const markSeen = (state, id) => withSkill(state, id, { seen: true });
export const markPracticed = (state, id) => withSkill(state, id, { seen: true, practiced: true });

/** Tentativa sem pistas. Só conta um dia de cada vez; falhar volta a contar do zero. */
export function markSolo(state, id, won, day) {
  const { days } = skillOf(state, id);
  let now = [];
  if (won) now = days.includes(day) ? days : [...days, day];
  const gap = won ? GAPS[Math.min(now.length, GAPS.length) - 1] : 1;
  return withSkill(state, id, {
    seen: true, practiced: true, days: now, due: addDays(day, gap),
  });
}

/**
 * Uma pergunta falhada entra na revisão. Sai depois de acertar em todos os intervalos.
 * "sure" diz se havia certeza: acertar com dúvida pode ser sorte, por isso também entra e não avança.
 * Falhar com certeza (trap) passa à frente na revisão.
 */
export function markCard(state, id, right, day, sure = null) {
  const card = state.cards[id];
  const cards = { ...state.cards };
  if (!right) {
    cards[id] = { step: 0, due: addDays(day, GAPS[0]), ...(sure && { trap: true }) };
  } else if (sure === false) {
    if (!card || card.due <= day) cards[id] = { step: 0, ...card, due: addDays(day, GAPS[card ? card.step : 0]) };
  } else if (card && card.due <= day) {
    const step = card.step + 1;
    if (step >= GAPS.length) delete cards[id];
    else cards[id] = { step, due: addDays(day, GAPS[step]) };
  }
  return { ...state, cards };
}

const LAST = 2;

/** Guarda mais um erro de um tipo. `example` é o que se respondeu; ficam só os últimos. */
export function markError(state, kind, example, day) {
  const { count = 0, last = [] } = state.errors[kind] || {};
  return {
    ...state,
    errors: {
      ...state.errors,
      [kind]: {
        count: count + 1, last: [example, ...last].slice(0, LAST), day, days: [], due: addDays(day, GAPS[0]),
      },
    },
  };
}

/** Acertou com certeza depois da explicação. Fica corrigido em dois dias diferentes e sai da revisão. */
export function markFixed(state, kind, day) {
  const error = state.errors[kind];
  if (!error || error.days.includes(day)) return state;
  const days = [...error.days, day];
  const due = days.length >= MASTERY_DAYS ? null : addDays(day, GAPS[days.length]);
  return { ...state, errors: { ...state.errors, [kind]: { ...error, days, due } } };
}

/** Erros por corrigir primeiro, do mais comum para o menos comum. */
export const commonErrors = (state) => Object.entries(state.errors)
  .map(([kind, error]) => ({ kind, ...error, fixed: error.days.length >= MASTERY_DAYS }))
  .sort((a, b) => a.fixed - b.fixed || b.count - a.count || b.day.localeCompare(a.day));

export const markExam = (state, id, points) => ({
  ...state, exams: { ...state.exams, [id]: Math.max(points, state.exams[id] || 0) },
});

/** Revisão do dia: o que está em atraso há mais tempo, com perguntas e algoritmos misturados. */
export function reviewQueue(state, day, { skills, cards, errors = [] }, limits = { skills: 2, cards: 4, errors: 1 }) {
  const pick = (group, known, limit) => Object.entries(state[group])
    .filter(([id, { due }]) => due && due <= day && known.includes(id))
    .sort(([, a], [, b]) => Number(Boolean(b.trap)) - Number(Boolean(a.trap)) || a.due.localeCompare(b.due))
    .slice(0, limit)
    .map(([id]) => ({ kind: group, id }));
  const algorithms = pick('skills', skills, limits.skills);
  const questions = pick('cards', cards, limits.cards);
  const queue = pick('errors', errors, limits.errors);
  while (algorithms.length || questions.length) {
    queue.push(...questions.splice(0, 2), ...algorithms.splice(0, 1));
  }
  return queue;
}

/**
 * Treino misturado: uma pergunta de cada tema, com temas diferentes seguidos, e pelo meio
 * algoritmos já praticados. Quem joga tem de descobrir de que tema se trata.
 */
export function mixedSession(questions, practiced, random = Math.random, amount = 6) {
  const themes = shuffle([...new Set(questions.map(({ tema }) => tema))], random).slice(0, amount);
  const cards = themes.map((theme) => ({
    kind: 'cards', id: shuffle(questions.filter(({ tema }) => tema === theme), random)[0].id,
  }));
  const skills = shuffle(practiced, random).slice(0, 2).map((id) => ({ kind: 'skills', id }));
  return [...cards.slice(0, 2), ...skills.slice(0, 1), ...cards.slice(2, 4), ...skills.slice(1), ...cards.slice(4)];
}

export function nextReview(state) {
  const dates = [state.skills, state.cards, state.errors].flatMap(Object.values).map(({ due }) => due).filter(Boolean);
  return dates.sort()[0] || null;
}
