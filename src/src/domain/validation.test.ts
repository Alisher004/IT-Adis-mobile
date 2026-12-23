import type { Question, TestInput } from '../types';
import { validateQuestion, validateTest } from './validation';

const validSingle: Question = {
  id: 'q1',
  type: 'single',
  prompt: 'Суроо',
  points: 1,
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
  correctOptionIds: ['a'],
  acceptedAnswers: [],
};

const validInput: TestInput = {
  title: 'Тест',
  description: '',
  timeLimitSec: 600,
  passScore: 60,
  questions: [validSingle],
};

describe('validateQuestion', () => {
  it('туура суроо катасыз', () => {
    expect(validateQuestion(validSingle)).toEqual([]);
  });

  it('single: эки туура вариант ката берет', () => {
    const errors = validateQuestion({ ...validSingle, correctOptionIds: ['a', 'b'] });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('multiple: туура вариант жок болсо ката', () => {
    const errors = validateQuestion({ ...validSingle, type: 'multiple', correctOptionIds: [] });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('text: кабыл алынуучу жооп жок болсо ката', () => {
    const errors = validateQuestion({ ...validSingle, type: 'text', options: [], correctOptionIds: [], acceptedAnswers: [' '] });
    expect(errors.length).toBeGreaterThan(0);
  });

  it('упай 0 болсо ката', () => {
    expect(validateQuestion({ ...validSingle, points: 0 }).length).toBeGreaterThan(0);
  });
});

describe('validateTest', () => {
  it('туура тест катасыз', () => {
    expect(validateTest(validInput)).toEqual([]);
  });

  it('аталышы бош болсо ката', () => {
    expect(validateTest({ ...validInput, title: '  ' }).length).toBeGreaterThan(0);
  });

  it('өтүү балл чектен чыкса ката', () => {
    expect(validateTest({ ...validInput, passScore: 101 }).length).toBeGreaterThan(0);
  });

  it('убакыт 0 болсо ката, null болсо туура', () => {
    expect(validateTest({ ...validInput, timeLimitSec: 0 }).length).toBeGreaterThan(0);
    expect(validateTest({ ...validInput, timeLimitSec: null })).toEqual([]);
  });

  it('суроосуз тест ката', () => {
    expect(validateTest({ ...validInput, questions: [] }).length).toBeGreaterThan(0);
  });

  it('ката суроонун номери менен көрсөтүлөт', () => {
    const errors = validateTest({ ...validInput, questions: [validSingle, { ...validSingle, id: 'q2', prompt: '' }] });
    expect(errors.some((e) => e.startsWith('2-суроо:'))).toBe(true);
  });
});
