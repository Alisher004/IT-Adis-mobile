import type { Option, Question } from '@/types';
import { newId } from '@/utils/id';
import { getDb } from './database';
import { createUser, saveQuestion, saveTest } from './repository';

let booted = false;

/**
 * При первом запуске создаёт демо-пользователей и тест, чтобы сразу можно было проверить сценарии.
 * Два студента нужны, чтобы проверить изоляцию: один не видит попытки другого.
 */
export function bootstrapApp(): void {
  if (booted) return;
  booted = true;

  const count = getDb().getFirstSync<{ c: number }>('SELECT COUNT(*) AS c FROM users');
  if (count && count.c > 0) return;

  const teacher = createUser('Мугалим', 'teacher');
  createUser('Студент 1', 'student');
  createUser('Студент 2', 'student');

  const testId = saveTest(teacher, {
    title: 'Демо тест: UI/UX негиздери',
    description: 'Үлгү тест. Студенттер үчүн жыйынтыкты текшерүүгө арналган.',
    passingScore: 70,
  });

  const questions: Question[] = [
    {
      id: newId(),
      text: 'Figma программасында компонент кантип түзүлөт?',
      type: 'single',
      points: 1,
      options: [option('Frame', false), option('Component (Ctrl/Cmd + Alt + K)', true), option('Group', false)],
    },
    {
      id: newId(),
      text: 'Мобилдик интерфейс үчүн кайсылары туура?',
      type: 'multiple',
      points: 2,
      options: [
        option('Басылуучу аймак кеминде 44×44 пиксель болушу керек', true),
        option('Негизги аракеттер колдун жетүүсүнө оңой жерде болушу керек', true),
        option('Текст 8 пикселден кичине болушу мүмкүн', false),
      ],
    },
    {
      id: newId(),
      text: 'Прототипте экрандардын ортосундагы өтүүлөр эмне үчүн керек?',
      type: 'single',
      points: 1,
      options: [option('Колдонуучунун жолун текшерүү үчүн', true), option('Файлдын көлөмүн азайтуу үчүн', false)],
    },
  ];

  for (const question of questions) {
    saveQuestion(teacher, testId, question);
  }
}

function option(text: string, isCorrect: boolean): Option {
  return { id: newId(), text, isCorrect };
}
