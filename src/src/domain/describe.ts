import type { AnswerValue, Question } from '../types';

const NO_ANSWER = 'Жооп берилген эмес';

/** Колдонуучунун жообун текст түрүндө көрсөтөт (натыйжа экраны үчүн). */
export function describeAnswer(question: Question, value: AnswerValue | undefined): string {
  if (!value) return NO_ANSWER;
  if ('text' in value) return value.text.trim() || NO_ANSWER;

  const labels = value.optionIds
    .map((id) => question.options.find((o) => o.id === id)?.label)
    .filter((label): label is string => Boolean(label));
  return labels.length > 0 ? labels.join(', ') : NO_ANSWER;
}

/** Туура жоопту текст түрүндө көрсөтөт. */
export function describeCorrect(question: Question): string {
  if (question.type === 'text') return question.acceptedAnswers.join(' / ');

  return question.correctOptionIds
    .map((id) => question.options.find((o) => o.id === id)?.label)
    .filter((label): label is string => Boolean(label))
    .join(', ');
}
