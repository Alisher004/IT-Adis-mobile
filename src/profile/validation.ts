export const MIN_PASSWORD = 8;

export type PasswordIssue = 'short' | 'mismatch';

export function checkNewPassword(password: string, repeat: string): PasswordIssue | null {
  if (password.length < MIN_PASSWORD) return 'short';
  if (password !== repeat) return 'mismatch';
  return null;
}

/** SQL update_my_name() менен бирдей: ашыкча боштуктар жок, 2–60 белги. */
export function normalizeName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function checkName(raw: string): 'length' | null {
  const n = Array.from(normalizeName(raw)).length;
  return n < 2 || n > 60 ? 'length' : null;
}
