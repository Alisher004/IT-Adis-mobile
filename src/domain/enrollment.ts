import type { AppData } from './types';

export type EnrollmentCheck = { ok: true } | { ok: false; reason: string };

/**
 * Студент курска жазыла алабы?
 * - курс бар болушу керек;
 * - учурдагы активдүү курс аяктаганга чейин башка курска жазылууга болбойт;
 * - бул курс буга чейин сертификат менен аяктаса, кайра жазылбайт;
 * - алдын ала талап болсо, ал курс аяктаган болушу керек.
 */
export function canEnroll(args: {
  studentId: string;
  courseId: string;
  data: AppData;
}): EnrollmentCheck {
  const { studentId, courseId, data } = args;
  const course = data.courses.find((c) => c.id === courseId);
  if (!course) {
    return { ok: false, reason: 'Курс табылган жок.' };
  }

  const mine = data.enrollments.filter((e) => e.studentId === studentId);

  if (mine.some((e) => e.courseId === courseId && e.status === 'active')) {
    return { ok: false, reason: 'Сиз бул курска буга чейин жазылгансыз.' };
  }

  if (data.certificates.some((c) => c.studentId === studentId && c.courseId === courseId)) {
    return { ok: false, reason: 'Бул курс боюнча сертификат буга чейин берилген.' };
  }

  const activeOther = mine.find((e) => e.status === 'active' && e.courseId !== courseId);
  if (activeOther) {
    return { ok: false, reason: 'Адегенде учурдагы курсту аяктаңыз.' };
  }

  if (course.prerequisiteCourseId) {
    const prereqDone = data.certificates.some(
      (c) => c.studentId === studentId && c.courseId === course.prerequisiteCourseId,
    );
    if (!prereqDone) {
      return { ok: false, reason: 'Алдын ала талап кылынган курс аяктала элек.' };
    }
  }

  return { ok: true };
}
