import { calculatePercent, isCorrectSelection, scoreAttempt, scoreQuestion } from '@/domain/scoring';

const single = {
  id: 'q1',
  points: 2,
  options: [
    { id: 'a', isCorrect: true },
    { id: 'b', isCorrect: false },
    { id: 'c', isCorrect: false },
  ],
};

const multiple = {
  id: 'q2',
  points: 3,
  options: [
    { id: 'a', isCorrect: true },
    { id: 'b', isCorrect: true },
    { id: 'c', isCorrect: false },
  ],
};

describe('scoreQuestion', () => {
  it('gives full points for the correct single option', () => {
    expect(scoreQuestion(single, ['a'])).toBe(2);
  });

  it('gives zero for a wrong single option', () => {
    expect(scoreQuestion(single, ['b'])).toBe(0);
  });

  it('gives zero when a single-answer question has two options selected', () => {
    expect(scoreQuestion(single, ['a', 'b'])).toBe(0);
  });

  it('gives zero when nothing is selected', () => {
    expect(scoreQuestion(single, [])).toBe(0);
  });

  it('ignores duplicate selections', () => {
    expect(scoreQuestion(single, ['a', 'a'])).toBe(2);
  });

  it('requires every correct option for a multiple-answer question', () => {
    expect(scoreQuestion(multiple, ['a'])).toBe(0);
    expect(scoreQuestion(multiple, ['a', 'b'])).toBe(3);
    expect(scoreQuestion(multiple, ['b', 'a'])).toBe(3);
  });

  it('gives zero when a wrong option is added to a multiple-answer question', () => {
    expect(scoreQuestion(multiple, ['a', 'b', 'c'])).toBe(0);
  });

  it('never awards points for a question with no correct option', () => {
    const broken = { id: 'x', points: 5, options: [{ id: 'a', isCorrect: false }] };
    expect(isCorrectSelection(broken, [])).toBe(false);
    expect(scoreQuestion(broken, ['a'])).toBe(0);
  });
});

describe('scoreAttempt', () => {
  it('sums earned and total points and computes the percent', () => {
    const result = scoreAttempt([single, multiple], { q1: ['a'], q2: ['a'] }, 70);
    expect(result).toEqual({ earnedPoints: 2, totalPoints: 5, percent: 40, passed: false });
  });

  it('counts unanswered questions as zero', () => {
    const result = scoreAttempt([single, multiple], { q1: ['a'] }, 40);
    expect(result.earnedPoints).toBe(2);
    expect(result.totalPoints).toBe(5);
    expect(result.passed).toBe(true);
  });

  it('passes exactly at the passing threshold', () => {
    const a = { id: 'a', points: 7, options: [{ id: 'x', isCorrect: true }, { id: 'y', isCorrect: false }] };
    const b = { id: 'b', points: 3, options: [{ id: 'x', isCorrect: true }, { id: 'y', isCorrect: false }] };
    const result = scoreAttempt([a, b], { a: ['x'], b: ['y'] }, 70);
    expect(result.percent).toBe(70);
    expect(result.passed).toBe(true);
  });

  it('fails just below the threshold', () => {
    const a = { id: 'a', points: 699, options: [{ id: 'x', isCorrect: true }] };
    const b = { id: 'b', points: 301, options: [{ id: 'x', isCorrect: true }] };
    const result = scoreAttempt([a, b], { a: ['x'] }, 70);
    expect(result.earnedPoints).toBe(699);
    expect(result.passed).toBe(false);
  });

  it('reports zero and not passed for a test without points', () => {
    expect(scoreAttempt([], {}, 0)).toEqual({ earnedPoints: 0, totalPoints: 0, percent: 0, passed: false });
  });
});

describe('calculatePercent', () => {
  it('rounds to two decimal places', () => {
    expect(calculatePercent(2, 3)).toBe(66.67);
  });

  it('returns zero when the total is zero', () => {
    expect(calculatePercent(0, 0)).toBe(0);
  });
});
