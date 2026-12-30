import { addDays, MASTERY_DAYS } from './study';

/**
 * Hábito: dias seguidos a jogar, desafio do dia e conquistas. São funções puras sobre o mesmo
 * estado de study.js, com log: ['AAAA-MM-DD'] e daily: { dia: { right, seconds } }.
 */
export const DAILY_SECONDS = 180;

export function markDay(state, day) {
  const { log = [] } = state;
  return log.includes(day) ? state : { ...state, log: [...log, day].sort() };
}

/** Dias seguidos até hoje. Se hoje ainda não se jogou, a sequência de ontem continua viva. */
export function streakOf({ log = [] }, today) {
  let day = log.includes(today) ? today : addDays(today, -1);
  let count = 0;
  while (log.includes(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export const bestStreak = (state) => Math.max(0, ...(state.log || []).map((day) => streakOf(state, day)));

/** Os sete dias da semana de `today`, a começar na segunda-feira. */
export function weekOf({ log = [] }, today) {
  const [year, month, date] = today.split('-').map(Number);
  const offset = (new Date(year, month - 1, date).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(today, index - offset);
    return { day, done: log.includes(day), today: day === today };
  });
}

/** A mesma pergunta para toda a gente no mesmo dia, sem repetir até o banco acabar. */
export function dailyQuestion(questions, day) {
  const [year, month, date] = day.split('-').map(Number);
  const number = Math.round(Date.UTC(year, month - 1, date) / 86400000);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  let step = Math.max(1, Math.floor(questions.length * 0.38));
  while (gcd(step, questions.length) !== 1) step += 1;
  return questions[(number * step) % questions.length];
}

/** Só conta a primeira resposta de cada dia. */
export function markDaily(state, day, right, seconds) {
  const { daily = {} } = state;
  return daily[day] ? state : { ...state, daily: { ...daily, [day]: { right, seconds } } };
}

export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Conquistas tiradas do progresso. */
export function awardsOf(state) {
  const daily = Object.values(state.daily || {});
  const best = bestStreak(state);
  return [
    { name: 'Primeira execução', how: 'Pratica um algoritmo até ao fim.', done: Object.values(state.skills).some(({ practiced }) => practiced) },
    { name: 'De memória', how: `Faz um nível sem pistas em ${MASTERY_DAYS} dias diferentes.`, done: Object.values(state.skills).some(({ days }) => days.length >= MASTERY_DAYS) },
    { name: 'Tempo constante', how: 'Acerta num desafio do dia dentro dos 3 minutos.', done: daily.some(({ right, seconds }) => right && seconds <= DAILY_SECONDS) },
    { name: 'Depurador', how: 'Corrige um dos teus erros mais comuns.', done: Object.values(state.errors).some(({ days }) => days.length >= MASTERY_DAYS) },
    { name: 'Ciclo de 7', how: 'Joga sete dias seguidos.', done: best >= 7 },
    { name: 'Caso médio', how: 'Tira pelo menos 9,5 num exame.', done: Object.values(state.exams).some((points) => points >= 9.5) },
  ];
}
