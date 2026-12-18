export const MIN_BODY = 10;
export const MAX_BODY = 2000;

export type FeedbackIssue = 'rating' | 'tooShort' | 'tooLong';

/** SQL чектөөлөрү менен бирдей: рейтинг 1–5, текст 10–2000 белги (боштуксуз). */
export function checkFeedback(input: { rating: number; body: string }): FeedbackIssue | null {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) return 'rating';
  const length = input.body.trim().length;
  if (length < MIN_BODY) return 'tooShort';
  if (length > MAX_BODY) return 'tooLong';
  return null;
}
