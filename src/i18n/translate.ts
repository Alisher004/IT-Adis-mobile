import { ky, type Dictionary, type TranslationKey } from './ky';
import { ru } from './ru';

export const languages = ['ky', 'ru'] as const;
export type Language = (typeof languages)[number];

/** Тил аталыштары ар дайым өз тилинде көрсөтүлөт. */
export const languageNames: Record<Language, string> = { ky: 'Кыргызча', ru: 'Русский' };

const dictionaries: Record<Language, Dictionary> = { ky, ru };

export function translate(language: Language, key: TranslationKey): string {
  return dictionaries[language][key];
}

/** «2-орунга чейин 55 упай калды» / «До 2-го места осталось 55 баллов». */
export function formatGap(language: Language, place: number, points: string): string {
  return language === 'ky' ? `${place}-орунга чейин ${points} упай калды` : `До ${place}-го места осталось ${points} баллов`;
}

/**
 * Сан менен колдонулган сөз. Орусчада үч форма бар, кыргызчада сандан кийин
 * сөз өзгөрбөйт. `Intl.PluralRules` бардык түзмөктө боло бербегендиктен кол менен.
 */
export function formatRecords(language: Language, count: number): string {
  if (language === 'ky') return `${count} жазуу`;
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} запись`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} записи`;
  return `${count} записей`;
}
