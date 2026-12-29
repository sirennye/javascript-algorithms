import {
  addDays, dayText, emptyState, markCard, markExam, markPracticed, markSeen, markSolo,
  nextReview, reviewQueue, statusOf,
} from '../study';

const DAY = '2026-12-30';

describe('sistema de estudo', () => {
  it('soma dias, passando o ano', () => {
    expect(addDays(DAY, 3)).toBe('2027-01-02');
    expect(dayText(new Date(2027, 0, 5))).toBe('2027-01-05');
  });

  it('só dá um tema por dominado em dois dias diferentes', () => {
    let state = emptyState();
    expect(statusOf(state, 'a')).toBe('novo');
    state = markSeen(state, 'a');
    expect(statusOf(state, 'a')).toBe('visto');
    state = markPracticed(state, 'a');
    expect(statusOf(state, 'a')).toBe('praticado');
    state = markSolo(markSolo(state, 'a', true, DAY), 'a', true, DAY);
    expect(statusOf(state, 'a')).toBe('praticado');
    expect(state.skills.a.due).toBe('2026-12-31');
    state = markSolo(state, 'a', true, '2026-12-31');
    expect(statusOf(state, 'a')).toBe('dominado');
    expect(state.skills.a.due).toBe('2027-01-03');
    state = markSolo(state, 'a', false, '2027-01-03');
    expect(statusOf(state, 'a')).toBe('praticado');
  });

  it('espaça as perguntas falhadas até saírem da revisão', () => {
    let state = markCard(emptyState(), 'q', true, DAY);
    expect(state.cards).toEqual({});
    state = markCard(state, 'q', false, DAY);
    expect(state.cards.q).toEqual({ step: 0, due: '2026-12-31' });
    expect(markCard(state, 'q', true, DAY)).toEqual(state);
    let turns = 0;
    while (state.cards.q) {
      state = markCard(state, 'q', true, state.cards.q.due);
      turns += 1;
    }
    expect(turns).toBe(4);
  });

  it('mistura perguntas e algoritmos em atraso', () => {
    let state = markSolo(markSolo(emptyState(), 'a', true, DAY), 'b', false, DAY);
    ['q1', 'q2', 'q3', 'velha'].forEach((id) => { state = markCard(state, id, false, DAY); });
    const known = { skills: ['a', 'b'], cards: ['q1', 'q2', 'q3'] };
    expect(reviewQueue(state, DAY, known)).toEqual([]);
    expect(nextReview(state)).toBe('2026-12-31');
    expect(reviewQueue(state, '2026-12-31', known).map(({ id }) => id)).toEqual(['q1', 'q2', 'a', 'q3', 'b']);
  });

  it('guarda a melhor nota de cada exame', () => {
    expect(markExam(markExam(emptyState(), 'x', 12), 'x', 8).exams.x).toBe(12);
  });
});
