import { errorOf } from '../data/erros';
import { answerText } from '../engine/exam';
import { markDaily, markDay } from '../engine/habit';
import {
  dayText, emptyState, markCard, markError, markExam, markFixed, markPracticed, markSeen, markSolo, statusOf,
} from '../engine/study';

/** Progresso guardado neste navegador. O jogo funciona mesmo sem armazenamento. */
const KEY = 'proximo-passo:estudo';

function load() {
  try {
    return { ...emptyState(), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return emptyState();
  }
}

let state = load();

function save(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Sem armazenamento, o progresso dura só até fechar a página.
  }
}

export const today = () => dayText();
export const study = () => state;
export const status = (id) => statusOf(state, id);
export const saveSeen = (id) => save(markSeen(state, id));
/** Praticar ou responder conta como dia jogado. */
const act = (next) => save(markDay(next, today()));
export const savePracticed = (id) => act(markPracticed(state, id));
export const saveSolo = (id, won) => act(markSolo(state, id, won, today()));
export const saveCard = (id, right, sure) => act(markCard(state, id, right, today(), sure));
export const saveError = (kind, example) => save(markError(state, kind, example, today()));
export const saveDaily = (day, right, seconds) => save(markDaily(state, day, right, seconds));
export const saveFixed = (kind) => save(markFixed(state, kind, today()));

/** Guarda a resposta a uma pergunta e, se estiver errada, o tipo de erro e o que se respondeu. */
export function saveAnswer(question, answer, right, sure) {
  saveCard(question.id, right, sure);
  if (!right && answer !== '') saveError(errorOf(question.id), { id: question.id, given: answerText(question, answer) });
}
export const saveExam = (id, points) => act(markExam(state, id, points));

/** Os exames usam os mesmos quatro estados: 35% é o mínimo do teste e 90% já é domínio. */
export function examStatus(id) {
  const points = state.exams[id];
  if (points === undefined) return 'novo';
  if (points >= 14.4) return 'dominado';
  return points >= 5.6 ? 'praticado' : 'visto';
}

/** Preferências da página inicial. Estão todas ligadas até alguém as desligar. */
const CHOICES = 'proximo-passo:opcoes';
let choices = {};
try {
  choices = JSON.parse(localStorage.getItem(CHOICES)) || {};
} catch {
  // Sem armazenamento, ficam os valores de origem.
}
export const preference = (name) => choices[name] !== false;
export function setPreference(name, value) {
  choices = { ...choices, [name]: value };
  try {
    localStorage.setItem(CHOICES, JSON.stringify(choices));
  } catch {
    // Sem armazenamento, a escolha dura até fechar a página.
  }
}
