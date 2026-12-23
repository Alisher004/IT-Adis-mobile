import type { Question, Test } from '../types';
import { isAnswered, isCorrect, normalizeText, scoreTest } from './scoring';

const singleQ: Question = {
  id: 'q1',
  type: 'single',
  prompt: 'Функция кайсы сөз менен түзүлөт?',
  points: 2,
  options: [
    { id: 'a', label: 'def' },
    { id: 'b', label: 'function' },
  ],
  correctOptionIds: ['a'],
  acceptedAnswers: [],
};

const multiQ: Question = {
  id: 'q2',
  type: 'multiple',
  prompt: 'Өзгөрүлмө типтер?',
  points: 3,
  options: [
    { id: 'a', label: 'list' },
    { id: 'b', label: 'dict' },
    { id: 'c', label: 'tuple' },
  ],
  correctOptionIds: ['a', 'b'],
  acceptedAnswers: [],
};

const textQ: Question = {
  id: 'q3',
  type: 'text',
  prompt: 'Узундукту алуучу функция?',
  points: 1,
  options: [],
  correctOptionIds: [],
  acceptedAnswers: ['len'],
};

const test: Test = {
  id: 't1',
  title: 'Тест',
  description: '',
  timeLimitSec: null,
  passScore: 60,
  questions: [singleQ, multiQ, textQ],
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('normalizeText', () => {
  it('регистрди, бошлуктарды жана len() формасын бирдейлейт', () => {
    expect(normalizeText('  LEN() ')).toBe('len');
    expect(normalizeText('len ( )')).toBe('len');
    expect(normalizeText('len;')).toBe('len');
  });
});

describe('isCorrect', () => {
  it('single: туура вариант', () => {
    expect(isCorrect(singleQ, { optionIds: ['a'] })).toBe(true);
  });

  it('single: туура эмес вариант', () => {
    expect(isCorrect(singleQ, { optionIds: ['b'] })).toBe(false);
  });

  it('single: эки вариант тандалса туура эмес', () => {
    expect(isCorrect(singleQ, { optionIds: ['a', 'b'] })).toBe(false);
  });

  it('multiple: топтом так бирдей болсо туура, тартиби маанилүү эмес', () => {
    expect(isCorrect(multiQ, { optionIds: ['b', 'a'] })).toBe(true);
  });

  it('multiple: кемчилиги бар топтом 0 упай', () => {
    expect(isCorrect(multiQ, { optionIds: ['a'] })).toBe(false);
  });

  it('multiple: ашыгы бар топтом 0 упай', () => {
    expect(isCorrect(multiQ, { optionIds: ['a', 'b', 'c'] })).toBe(false);
  });

  it('text: normalize кылынган жооп кабыл алынат', () => {
    expect(isCorrect(textQ, { text: '  LEN() ' })).toBe(true);
  });

  it('text: башка сөз туура эмес', () => {
    expect(isCorrect(textQ, { text: 'length' })).toBe(false);
  });

  it('бош жооп туура эмес', () => {
    expect(isCorrect(textQ, { text: '   ' })).toBe(false);
    expect(isCorrect(singleQ, undefined)).toBe(false);
  });
});

describe('isAnswered', () => {
  it('бош жооп берилген эмес деп эсептелет', () => {
    expect(isAnswered(multiQ, { optionIds: [] })).toBe(false);
    expect(isAnswered(textQ, { text: ' ' })).toBe(false);
    expect(isAnswered(textQ, { text: 'len' })).toBe(true);
  });
});

describe('scoreTest', () => {
  it('бардыгы туура болсо 100%, өттү', () => {
    const score = scoreTest(test, {
      q1: { optionIds: ['a'] },
      q2: { optionIds: ['a', 'b'] },
      q3: { text: 'len()' },
    });
    expect(score.earned).toBe(6);
    expect(score.maxPoints).toBe(6);
    expect(score.percent).toBe(100);
    expect(score.passed).toBe(true);
  });

  it('жооп берилбеген суроолор 0 упай, маалымат туура сакталат', () => {
    const score = scoreTest(test, { q1: { optionIds: ['a'] } });
    expect(score.earned).toBe(2);
    expect(score.results.map((r) => r.correct)).toEqual([true, false, false]);
    expect(score.passed).toBe(false);
  });

  it('өтүү балл так чегинде өтөт', () => {
    const custom: Test = {
      ...test,
      passScore: 60,
      questions: [{ ...singleQ, points: 6 }, { ...textQ, id: 'x', points: 4 }],
    };
    // 6 / 10 = 60% -> өтөт
    const atBoundary = scoreTest(custom, { q1: { optionIds: ['a'] } });
    expect(atBoundary.passed).toBe(true);
    // 5 / 10 = 50% -> өтпөйт
    const below = scoreTest({ ...custom, questions: [{ ...singleQ, points: 5 }, { ...textQ, id: 'x', points: 5 }] }, {
      q1: { optionIds: ['a'] },
    });
    expect(below.passed).toBe(false);
  });

  it('пайыз туура тегеректелет', () => {
    const custom: Test = {
      ...test,
      questions: [
        { ...singleQ, points: 1 },
        { ...singleQ, id: 'q9', points: 1 },
        { ...singleQ, id: 'q8', points: 1 },
      ],
    };
    const score = scoreTest(custom, { q1: { optionIds: ['a'] }, q9: { optionIds: ['a'] } });
    expect(score.percent).toBe(67);
  });

  it('суроолор жок болсо 0%, өтпөйт', () => {
    const empty: Test = { ...test, questions: [] };
    const score = scoreTest(empty, {});
    expect(score.percent).toBe(0);
    expect(score.passed).toBe(false);
  });
});
