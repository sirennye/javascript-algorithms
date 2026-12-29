import bank from '../../data/perguntas-aed.json';
import {
  pickQuestions, isCorrect, answerText, grade,
} from '../exam';

describe('modo exame', () => {
  it('aceita a resposta certa de todas as perguntas e recusa respostas vazias', () => {
    bank.perguntas.forEach((question) => {
      const text = question.tipo === 'sequencia' ? question.resposta.join(', ') : question.resposta;
      expect(isCorrect(question, text)).toBe(true);
      expect(isCorrect(question, '')).toBe(false);
      expect(isCorrect(question, undefined)).toBe(false);
    });
  });

  it('baralha as opções sem perder a certa', () => {
    const original = Object.fromEntries(bank.perguntas.map((question) => [question.id, question]));
    pickQuestions(bank.perguntas, null, 100).forEach((question) => {
      const source = original[question.id];
      if (question.tipo === 'escolha') {
        expect(question.opcoes[question.resposta]).toBe(source.opcoes[source.resposta]);
      }
    });
    expect(pickQuestions(bank.perguntas, ['AVL'], 8).every(({ tema }) => tema === 'AVL')).toBe(true);
  });

  it('tolera formas diferentes de escrever a mesma resposta', () => {
    const sequence = { tipo: 'sequencia', resposta: [0, 2, -4, '∞'] };
    expect(isCorrect(sequence, '[0 2 −4 inf]')).toBe(true);
    expect(isCorrect(sequence, '0, 2, 4, inf')).toBe(false);
    expect(isCorrect({ tipo: 'sequencia', resposta: ['A', 'C', 'B'] }, 'acb')).toBe(true);
    expect(isCorrect({ tipo: 'sequencia', resposta: ['A', 'C', 'B'] }, 'A->C->B')).toBe(true);
    expect(isCorrect({ tipo: 'curta', resposta: '8 s' }, '8')).toBe(true);
    expect(isCorrect({ tipo: 'curta', resposta: '8 s' }, '8 segundos')).toBe(true);
    expect(isCorrect({ tipo: 'curta', resposta: '8 s' }, '8 min')).toBe(false);
    expect(isCorrect({ tipo: 'curta', resposta: '75%' }, '0,75')).toBe(true);
    expect(isCorrect({ tipo: 'curta', resposta: '75%' }, '25%')).toBe(false);
  });

  it('dá a nota em 16 valores', () => {
    expect(grade(16, 16)).toEqual({ points: 16, passed: true, stars: 3 });
    expect(grade(5, 16)).toEqual({ points: 5, passed: false, stars: 0 });
    expect(grade(6, 16).passed).toBe(true);
    expect(answerText({ tipo: 'curta' }, '')).toBe('Sem resposta');
  });
});
