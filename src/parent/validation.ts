/** Код форматы: ADIS- + 6 белги (серверде да ушундай: 0/O/1/I/L жок). */
const CODE = /^ADIS-[A-HJ-NP-Z2-9]{6}$/;

/** Колдонуучу кичине тамга, боштук же сызыкчасыз жазса да болот: «adis 482913» → «ADIS-482913». Сервердеги normalize_code менен бирдей. */
export function normalizeCode(input: string): string {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.startsWith('ADIS') ? `ADIS-${clean.slice(4)}` : clean;
}

export type CodeIssue = 'empty' | 'format';

/** Жөнөтүүдөн мурунку жергиликтүү текшерүү. Акыркы чечимди сервер кабыл алат. */
export function checkCode(input: string): CodeIssue | null {
  const code = normalizeCode(input);
  if (!code) return 'empty';
  return CODE.test(code) ? null : 'format';
}

export type LinkStatus = 'linked' | 'already_linked' | 'invalid' | 'expired' | 'used' | 'rate_limited';

export function isLinkStatus(value: string): value is LinkStatus {
  return ['linked', 'already_linked', 'invalid', 'expired', 'used', 'rate_limited'].includes(value);
}

export type AchievementKey = 'first_accepted' | 'five_accepted' | 'perfect_score' | 'top3' | 'all_done';
