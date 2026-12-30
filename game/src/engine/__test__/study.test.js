import {
  addDays, commonErrors, dayText,
  emptyState, markCard, markError, markExam, markFixed, markPracticed, markSeen, markSolo,
  mixedSession, nextReview, reviewQueue, statusOf,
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

  it('acertar com dúvida entra na revisão e falhar com certeza passa à frente', () => {
    let state = markCard(emptyState(), 'sorte', true, DAY, false);
    expect(state.cards.sorte).toEqual({ step: 0, due: '2026-12-31' });
    state = markCard(state, 'sorte', true, '2026-12-31', false);
    expect(state.cards.sorte).toEqual({ step: 0, due: '2027-01-01' });
    state = markCard(state, 'sorte', true, '2027-01-01', true);
    expect(state.cards.sorte.step).toBe(1);
    expect(markCard(emptyState(), 'x', true, DAY, true).cards).toEqual({});
    state = markCard(markCard(emptyState(), 'a', false, DAY, false), 'z', false, DAY, true);
    expect(reviewQueue(state, '2027-01-02', { skills: [], cards: ['a', 'z'] }).map(({ id }) => id)).toEqual(['z', 'a']);
  });

  it('o treino misturado nunca repete um tema', () => {
    const questions = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].flatMap((tema) => [1, 2, 3].map((n) => ({ id: `${tema}${n}`, tema })));
    const session = mixedSession(questions, ['x', 'y', 'z']);
    const themes = session.filter(({ kind }) => kind === 'cards').map(({ id }) => id[0]);
    expect(new Set(themes).size).toBe(6);
    expect(session.filter(({ kind }) => kind === 'skills')).toHaveLength(2);
    expect(mixedSession(questions, [])).toHaveLength(6);
  });

  it('guarda os erros mais comuns até ficarem corrigidos em dois dias', () => {
    let state = markError(emptyState(), 'a', { text: '1' }, DAY);
    ['2', '3', '4'].forEach((text) => { state = markError(state, 'b', { text }, DAY); });
    expect(commonErrors(state).map(({ kind, count }) => [kind, count])).toEqual([['b', 3], ['a', 1]]);
    expect(state.errors.b.last).toEqual([{ text: '4' }, { text: '3' }]);
    const known = { skills: [], cards: [], errors: ['a', 'b'] };
    expect(reviewQueue(state, '2026-12-31', known)).toHaveLength(1);
    state = markFixed(markFixed(state, 'b', DAY), 'b', DAY);
    expect(commonErrors(state)[0].fixed).toBe(false);
    state = markFixed(state, 'b', '2027-01-02');
    expect(commonErrors(state).map(({ kind, fixed }) => [kind, fixed])).toEqual([['a', false], ['b', true]]);
    expect(state.errors.b.due).toBe(null);
    expect(commonErrors(markError(state, 'b', { text: '5' }, '2027-01-03'))[0]).toMatchObject({ kind: 'b', count: 4, fixed: false });
  });

  it('guarda a melhor nota de cada exame', () => {
    expect(markExam(markExam(emptyState(), 'x', 12), 'x', 8).exams.x).toBe(12);
  });
});
