import { errorOf } from '../data/erros';
import { answerText } from '../engine/exam';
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
export const savePracticed = (id) => save(markPracticed(state, id));
export const saveSolo = (id, won) => save(markSolo(state, id, won, today()));
export const saveCard = (id, right, sure) => save(markCard(state, id, right, today(), sure));
export const saveError = (kind, example) => save(markError(state, kind, example, today()));
export const saveFixed = (kind) => save(markFixed(state, kind, today()));

/** Guarda a resposta a uma pergunta e, se estiver errada, o tipo de erro e o que se respondeu. */
export function saveAnswer(question, answer, right, sure) {
  saveCard(question.id, right, sure);
  if (!right && answer !== '') saveError(errorOf(question.id), { id: question.id, given: answerText(question, answer) });
}
export const saveExam = (id, points) => save(markExam(state, id, points));

/** Os exames usam os mesmos quatro estados: 35% é o mínimo do teste e 90% já é domínio. */
export function examStatus(id) {
  const points = state.exams[id];
  if (points === undefined) return 'novo';
  if (points >= 14.4) return 'dominado';
  return points >= 5.6 ? 'praticado' : 'visto';
}
