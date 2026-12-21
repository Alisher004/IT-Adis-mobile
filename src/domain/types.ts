export type CertificateVariant = 'red' | 'blue';

export interface Student {
  id: string;
  name: string;
}

export interface Course {
  id: string;
  title: string;
  /** Курс башталыш үчүн алдын ала аякташ керек болгон курс (жок болсо — талап жок). */
  prerequisiteCourseId?: string;
}

export interface CourseProgress {
  studentId: string;
  courseId: string;
  /** Катышуу, 0–100. */
  attendancePercent: number;
  /** Финал тестинин упайы, 0–100. */
  finalTestScore: number;
  homeworkAccepted: number;
  homeworkRequired: number;
}

export interface Enrollment {
  studentId: string;
  courseId: string;
  enrolledAt: string;
  status: 'active' | 'completed';
}

/** Сертификат түзүлгөндөн кийин өзгөрбөйт (snapshot). */
export interface Certificate {
  /** Мисал: CERT-R-2026-084 (R = кызыл, B = көк). */
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  variant: CertificateVariant;
  score: number;
  issuedAt: string;
}

export interface AppData {
  courses: Course[];
  progress: CourseProgress[];
  enrollments: Enrollment[];
  certificates: Certificate[];
}
