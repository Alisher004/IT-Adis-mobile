/**
 * Калган секунддар. Таймер аракет башталган убакыттан эсептелет,
 * ошондуктан кайра ачканда же фон режимде да туура калат.
 */
export function remainingSeconds(startedAtIso: string, timeLimitSec: number, nowMs: number = Date.now()): number {
  const elapsed = Math.floor((nowMs - Date.parse(startedAtIso)) / 1000);
  return Math.max(0, timeLimitSec - elapsed);
}

/** 754 -> "12:34" */
export function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const minutes = Math.floor(s / 60);
  const seconds = s % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
