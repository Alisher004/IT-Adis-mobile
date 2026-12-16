/** Таза функциялар: тапшыруунун эрежелери. Серверде да (SQL) ушул эле эрежелер. */
export const ALLOWED_FORMATS = {
  py: 'text/x-python',
  zip: 'application/zip',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
} as const;

export type AllowedExtension = keyof typeof ALLOWED_FORMATS;

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_CODE_CHARS = 50_000;

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? '' : name.slice(dot + 1).toLowerCase();
}

export type FileCheck = { ok: true; ext: AllowedExtension; mime: string } | { ok: false; reason: 'format' | 'size' };

export function checkFile(name: string, size?: number): FileCheck {
  const ext = extensionOf(name);
  if (!Object.hasOwn(ALLOWED_FORMATS, ext)) return { ok: false, reason: 'format' };
  if (size !== undefined && size > MAX_FILE_BYTES) return { ok: false, reason: 'size' };
  return { ok: true, ext: ext as AllowedExtension, mime: ALLOWED_FORMATS[ext as AllowedExtension] };
}

export type SubmissionIssue = 'empty' | 'codeTooLong';

export function checkSubmission(input: { hasFile: boolean; code: string }): SubmissionIssue | null {
  if (input.code.length > MAX_CODE_CHARS) return 'codeTooLong';
  if (!input.hasFile && input.code.trim() === '') return 'empty';
  return null;
}

/** Android галереясы кээде кеңейтүүсүз ат берет: MIME түрүнөн толуктайбыз. */
export function nameWithExtension(name: string | null | undefined, mime?: string | null): string {
  const base = name || 'image';
  if (extensionOf(base)) return base;
  if (mime === 'image/png') return `${base}.png`;
  if (mime === 'image/webp') return `${base}.webp`;
  return `${base}.jpg`;
}

/** Storage жолу: <student_id>/<assignment_id>/<уникалдуу ат>.<ext>. SQL саясаты ушуну талап кылат. */
export function buildPath(studentId: string, assignmentId: string, ext: AllowedExtension, nonce: string): string {
  return `${studentId}/${assignmentId}/${nonce}.${ext}`;
}
