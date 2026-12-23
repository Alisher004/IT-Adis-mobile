import type { Question, TestInput } from '../types';

/** Суроонун каталарын кайтарат (номерсиз). */
export function validateQuestion(q: Question): string[] {
  const errors: string[] = [];

  if (!q.prompt.trim()) errors.push('Суроонун тексти бош болбошу керек');
  if (!Number.isInteger(q.points) || q.points < 1) {
    errors.push('Упай 1ден чоң бүтүн сан болушу керек');
  }

  if (q.type === 'text') {
    const accepted = q.acceptedAnswers.map((a) => a.trim()).filter(Boolean);
    if (accepted.length === 0) errors.push('Кабыл алынуучу кеминде бир жооп кошуңуз');
    return errors;
  }

  if (q.options.length < 2) errors.push('Кеминде 2 вариант керек');
  if (q.options.some((o) => !o.label.trim())) errors.push('Бош вариант калбашы керек');

  const validCorrect = q.correctOptionIds.filter((id) => q.options.some((o) => o.id === id)).length;
  if (q.type === 'single' && validCorrect !== 1) {
    errors.push('Бир гана туура вариант белгилениши керек');
  }
  if (q.type === 'multiple' && validCorrect < 1) {
    errors.push('Кеминде бир туура вариант белгилениши керек');
  }

  return errors;
}

/** Тесттин бардык каталарын кайтарат. Суроо каталары номери менен берилет. */
export function validateTest(input: TestInput): string[] {
  const errors: string[] = [];

  if (!input.title.trim()) errors.push('Тесттин аталышы бош болбошу керек');
  if (!Number.isInteger(input.passScore) || input.passScore < 0 || input.passScore > 100) {
    errors.push('Өтүү балл 0дон 100гө чейин болушу керек');
  }
  if (input.timeLimitSec !== null && (!Number.isInteger(input.timeLimitSec) || input.timeLimitSec <= 0)) {
    errors.push('Убакыт чектөөсү оң бүтүн сан же бош болушу керек');
  }
  if (input.questions.length === 0) errors.push('Кеминде бир суроо кошуңуз');

  input.questions.forEach((q, i) => {
    for (const message of validateQuestion(q)) {
      errors.push(`${i + 1}-суроо: ${message}`);
    }
  });

  return errors;
}
