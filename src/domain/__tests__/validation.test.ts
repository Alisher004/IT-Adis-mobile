import { validateQuestion, validateTestMeta, validateUserName } from '@/domain/validation';

describe('validateTestMeta', () => {
  it('accepts a valid title and passing score', () => {
    expect(validateTestMeta({ title: 'Тест', passingScore: 70 })).toEqual([]);
  });

  it('requires a non-empty title', () => {
    expect(validateTestMeta({ title: '   ', passingScore: 70 })).toEqual(['TITLE_REQUIRED']);
  });

  it('rejects a passing score outside 0..100 or not an integer', () => {
    expect(validateTestMeta({ title: 'T', passingScore: 101 })).toEqual(['PASSING_SCORE_RANGE']);
    expect(validateTestMeta({ title: 'T', passingScore: -1 })).toEqual(['PASSING_SCORE_RANGE']);
    expect(validateTestMeta({ title: 'T', passingScore: 70.5 })).toEqual(['PASSING_SCORE_RANGE']);
  });
});

describe('validateQuestion', () => {
  const ok = {
    text: 'Вопрос',
    type: 'single' as const,
    points: 1,
    options: [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: false },
    ],
  };

  it('accepts a valid single-answer question', () => {
    expect(validateQuestion(ok)).toEqual([]);
  });

  it('rejects a single-answer question with two correct options', () => {
    const errors = validateQuestion({
      ...ok,
      options: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: true },
      ],
    });
    expect(errors).toEqual(['SINGLE_NEEDS_ONE_CORRECT']);
  });

  it('allows several correct options for a multiple-answer question', () => {
    const errors = validateQuestion({
      ...ok,
      type: 'multiple',
      options: [
        { text: 'A', isCorrect: true },
        { text: 'B', isCorrect: true },
      ],
    });
    expect(errors).toEqual([]);
  });

  it('requires at least one correct option', () => {
    const errors = validateQuestion({
      ...ok,
      options: [
        { text: 'A', isCorrect: false },
        { text: 'B', isCorrect: false },
      ],
    });
    expect(errors).toEqual(['NO_CORRECT_OPTION']);
  });

  it('requires at least two options, each with text', () => {
    expect(validateQuestion({ ...ok, options: [{ text: 'A', isCorrect: true }] })).toContain('OPTIONS_MIN');
    expect(
      validateQuestion({
        ...ok,
        options: [
          { text: 'A', isCorrect: true },
          { text: ' ', isCorrect: false },
        ],
      }),
    ).toContain('OPTION_TEXT_REQUIRED');
  });

  it('requires a positive integer number of points', () => {
    expect(validateQuestion({ ...ok, points: 0 })).toEqual(['POINTS_INVALID']);
    expect(validateQuestion({ ...ok, points: 1.5 })).toEqual(['POINTS_INVALID']);
  });
});

describe('validateUserName', () => {
  it('requires a name', () => {
    expect(validateUserName('  ')).toEqual(['USER_NAME_REQUIRED']);
    expect(validateUserName('Айбек')).toEqual([]);
  });
});
