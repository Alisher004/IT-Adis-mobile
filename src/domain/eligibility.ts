import { CERTIFICATE_RULES, type CertificateRules } from './rules';
import type { CertificateVariant, CourseProgress } from './types';

export interface EligibilityResult {
  /** null — сертификат берилбейт. */
  variant: CertificateVariant | null;
  /** Берилбей турганынын себептери (UI үчүн). */
  reasons: string[];
}

export function homeworkRatio(p: Pick<CourseProgress, 'homeworkAccepted' | 'homeworkRequired'>): number {
  if (p.homeworkRequired <= 0) return 1;
  return Math.min(1, p.homeworkAccepted / p.homeworkRequired);
}

/**
 * Студенттин курстагы көрсөткүчүнө жараша сертификаттын түрүн аныктайт.
 * Таза функция: сактоо же тармак жок.
 */
export function evaluateEligibility(
  progress: CourseProgress,
  rules: CertificateRules = CERTIFICATE_RULES,
): EligibilityResult {
  const reasons: string[] = [];
  const ratio = homeworkRatio(progress);

  if (progress.attendancePercent < rules.minAttendancePercent) {
    reasons.push(`Катышуу кеминде ${rules.minAttendancePercent}% болушу керек (азыр ${progress.attendancePercent}%).`);
  }
  if (progress.finalTestScore < rules.minFinalTestScore) {
    reasons.push(`Тест упайы кеминде ${rules.minFinalTestScore} болушу керек (азыр ${progress.finalTestScore}).`);
  }
  if (ratio < rules.minHomeworkRatio) {
    reasons.push(`Үй тапшырмалардын кеминде ${Math.round(rules.minHomeworkRatio * 100)}% кабыл алынышы керек.`);
  }

  if (reasons.length > 0) {
    return { variant: null, reasons };
  }

  const isRed =
    progress.finalTestScore >= rules.redMinFinalTestScore &&
    (!rules.redRequiresAllHomework || ratio >= 1);

  return { variant: isRed ? 'red' : 'blue', reasons: [] };
}
