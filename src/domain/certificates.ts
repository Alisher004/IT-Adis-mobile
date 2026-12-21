import { evaluateEligibility } from './eligibility';
import type { Certificate, CertificateVariant, CourseProgress } from './types';

const ID_PATTERN = /^CERT-(R|B)-(\d{4})-(\d+)$/;
const PREFIX: Record<CertificateVariant, 'R' | 'B'> = { red: 'R', blue: 'B' };

/** Ошол жыл жана түр боюнча кийинки ырааттуу номерди берет (CERT-R-2026-084). */
export function nextCertificateId(
  existing: Certificate[],
  variant: CertificateVariant,
  year: number,
): string {
  const prefix = PREFIX[variant];
  let max = 0;
  for (const cert of existing) {
    const m = ID_PATTERN.exec(cert.id);
    if (m && m[1] === prefix && Number(m[2]) === year) {
      max = Math.max(max, Number(m[3]));
    }
  }
  return `CERT-${prefix}-${year}-${String(max + 1).padStart(3, '0')}`;
}

export type IssueResult =
  | { status: 'issued'; certificate: Certificate }
  /** Бул курс үчүн сертификат буга чейин бар — жаңысы түзүлбөйт, даражасы төмөндөтүлбөйт. */
  | { status: 'exists'; certificate: Certificate }
  | { status: 'not_eligible'; reasons: string[] };

export interface IssueInput {
  existing: Certificate[];
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  progress: CourseProgress;
  now: Date;
}

export function issueCertificate(input: IssueInput): IssueResult {
  const duplicate = input.existing.find(
    (c) => c.studentId === input.studentId && c.courseId === input.courseId,
  );
  if (duplicate) {
    return { status: 'exists', certificate: duplicate };
  }

  const eligibility = evaluateEligibility(input.progress);
  if (!eligibility.variant) {
    return { status: 'not_eligible', reasons: eligibility.reasons };
  }

  const certificate: Certificate = {
    id: nextCertificateId(input.existing, eligibility.variant, input.now.getFullYear()),
    studentId: input.studentId,
    studentName: input.studentName,
    courseId: input.courseId,
    courseTitle: input.courseTitle,
    variant: eligibility.variant,
    score: input.progress.finalTestScore,
    issuedAt: input.now.toISOString(),
  };
  return { status: 'issued', certificate };
}
