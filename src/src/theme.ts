import { Platform } from 'react-native';
import type { QuestionType, UserRole } from './types';

export const colors = {
  primary: '#0052A3',
  primarySoft: '#EAF2FF',
  success: '#0B7A36',
  successSoft: '#E7F6EC',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  bg: '#F4F6FA',
  card: '#FFFFFF',
  border: '#C9CFDB',
  text: '#0B1F3A',
  muted: '#5B6578',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = 14;

/** Код үчүн моно шрифт (экрандагы скриншот менен окшош) */
export const codeFont = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const typeLabels: Record<QuestionType, string> = {
  single: 'Бир жооптуу',
  multiple: 'Бир нече жооптуу',
  text: 'Тексттик жооп',
};

export const roleLabels: Record<UserRole, string> = {
  student: 'Студент',
  teacher: 'Мугалим',
  admin: 'Админ',
};
