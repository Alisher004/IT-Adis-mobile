import { newId } from '../domain/ids';
import type { Question, TestInput } from '../types';
import { listTests, saveTest } from './testsRepo';

/** Тесттер жок болсо демо тестти гана киргизет. */
export async function seedIfEmpty(): Promise<void> {
  const existing = await listTests();
  if (existing.length > 0) return;
  await saveTest(null, sampleTest());
}

function makeOptions(labels: string[]) {
  return labels.map((label) => ({ id: newId(), label }));
}

function single(prompt: string, labels: string[], correctIndex: number): Question {
  const options = makeOptions(labels);
  return {
    id: newId(),
    type: 'single',
    prompt,
    points: 1,
    options,
    correctOptionIds: [options[correctIndex].id],
    acceptedAnswers: [],
  };
}

function multiple(prompt: string, labels: string[], correctIndexes: number[]): Question {
  const options = makeOptions(labels);
  return {
    id: newId(),
    type: 'multiple',
    prompt,
    points: 2,
    options,
    correctOptionIds: correctIndexes.map((i) => options[i].id),
    acceptedAnswers: [],
  };
}

function text(prompt: string, accepted: string[]): Question {
  return {
    id: newId(),
    type: 'text',
    prompt,
    points: 1,
    options: [],
    correctOptionIds: [],
    acceptedAnswers: accepted,
  };
}

function sampleTest(): TestInput {
  return {
    title: 'Python негиздери',
    description: 'Python тилинин негизги түшүнүктөрү боюнча кыска тест.',
    timeLimitSec: 15 * 60,
    passScore: 60,
    questions: [
      single('Python тилинде функция кайсы ачкыч сөз менен түзүлөт?', ['def', 'function', 'func', 'define'], 0),
      multiple('Өзгөрүлмө (mutable) маалымат типтерин белгилеңиз:', ['list', 'dict', 'tuple', 'str'], [0, 1]),
      text('Тизменин узундугун алуучу функцияны жазыңыз:', ['len']),
      single('Кайсы сөз шарттуу оператор болуп саналат?', ['if', 'for', 'while', 'class'], 0),
      text('Python тилинде комментарий кайсы белги менен башталат?', ['#']),
    ],
  };
}
