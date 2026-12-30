import {
  awardsOf, bestStreak, clock, dailyQuestion, markDaily, markDay, streakOf, weekOf,
} from '../habit';
import { addDays, emptyState, markPracticed } from '../study';

const TODAY = '2026-12-30';
const played = (...days) => days.reduce(markDay, emptyState());

describe('hábito', () => {
  it('conta os dias seguidos e não parte a sequência antes de o dia acabar', () => {
    expect(streakOf(emptyState(), TODAY)).toBe(0);
    expect(streakOf(played('2026-12-28', '2026-12-29'), TODAY)).toBe(2);
    expect(streakOf(played('2026-12-28', '2026-12-29', TODAY, TODAY), TODAY)).toBe(3);
    expect(streakOf(played('2026-12-27', '2026-12-28'), TODAY)).toBe(0);
    expect(bestStreak(played('2026-12-01', '2026-12-02', TODAY))).toBe(2);
  });

  it('mostra a semana de segunda a domingo', () => {
    const week = weekOf(played('2026-12-28', TODAY), TODAY);
    expect(week.map(({ day }) => day)).toEqual(['2026-12-28', '2026-12-29', TODAY, '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(week.map(({ done }) => done)).toEqual([true, false, true, false, false, false, false]);
    expect(week[2].today).toBe(true);
  });

  it('não repete o desafio até passar por todas as perguntas', () => {
    const questions = Array.from({ length: 48 }, (_, index) => index);
    const seen = questions.map((index) => dailyQuestion(questions, addDays(TODAY, index)));
    expect(new Set(seen).size).toBe(48);
    expect(dailyQuestion(questions, TODAY)).toBe(seen[0]);
  });

  it('guarda só a primeira resposta do dia', () => {
    const state = markDaily(markDaily(emptyState(), TODAY, false, 40), TODAY, true, 10);
    expect(state.daily[TODAY]).toEqual({ right: false, seconds: 40 });
    expect(clock(180)).toBe('3:00');
    expect(clock(65)).toBe('1:05');
  });

  it('dá conquistas a partir do progresso', () => {
    const done = (state) => awardsOf(state).filter((award) => award.done).map(({ name }) => name);
    expect(done(emptyState())).toEqual([]);
    expect(done(markDaily(markPracticed(emptyState(), 'a'), TODAY, true, 181))).toEqual(['Primeira execução']);
    expect(done(markDaily(emptyState(), TODAY, true, 180))).toEqual(['Tempo constante']);
  });
});
