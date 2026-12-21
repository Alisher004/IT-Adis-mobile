import { CERTIFICATE_RULES } from '../rules';
import { evaluateEligibility } from '../eligibility';
import { issueCertificate, nextCertificateId } from '../certificates';
import { canEnroll } from '../enrollment';
import type { AppData, Certificate, CourseProgress } from '../types';

const base: CourseProgress = {
  studentId: 's1',
  courseId: 'c1',
  attendancePercent: 96,
  finalTestScore: 98,
  homeworkAccepted: 6,
  homeworkRequired: 6,
};

const now = new Date('2026-12-21T10:00:00Z');

describe('evaluateEligibility', () => {
  it('кызыл: тест 90+ жана бардык үй тапшырма', () => {
    expect(evaluateEligibility(base).variant).toBe('red');
  });

  it('көк: тест 90дан төмөн, бирок өтсө', () => {
    expect(evaluateEligibility({ ...base, finalTestScore: 75 }).variant).toBe('blue');
  });

  it('кызыл эмес: тест 90+ болсо да бардык үй тапшырма жок болсо — көк', () => {
    const p = { ...base, homeworkAccepted: 5 };
    expect(evaluateEligibility(p).variant).toBe('blue');
  });

  it('катышуу босогодон төмөн болсо сертификат жок жана себеп көрсөтүлөт', () => {
    const r = evaluateEligibility({ ...base, attendancePercent: 50 });
    expect(r.variant).toBeNull();
    expect(r.reasons.length).toBeGreaterThan(0);
  });

  it('тест өтүү упайынан төмөн болсо сертификат жок', () => {
    const r = evaluateEligibility({ ...base, finalTestScore: CERTIFICATE_RULES.minFinalTestScore - 1 });
    expect(r.variant).toBeNull();
  });

  it('босого чегинде турган маани кабыл алынат', () => {
    const r = evaluateEligibility({
      ...base,
      attendancePercent: CERTIFICATE_RULES.minAttendancePercent,
      finalTestScore: CERTIFICATE_RULES.minFinalTestScore,
      homeworkAccepted: 5,
      homeworkRequired: 6,
    });
    expect(r.variant).toBe('blue');
  });
});

describe('nextCertificateId', () => {
  it('биринчи сертификат 001 номери менен', () => {
    expect(nextCertificateId([], 'red', 2026)).toBe('CERT-R-2026-001');
  });

  it('түр жана жыл боюнча өзүнчө эсептелет', () => {
    const existing = [
      { id: 'CERT-R-2026-084' },
      { id: 'CERT-B-2026-010' },
      { id: 'CERT-R-2025-500' },
    ] as Certificate[];
    expect(nextCertificateId(existing, 'red', 2026)).toBe('CERT-R-2026-085');
    expect(nextCertificateId(existing, 'blue', 2026)).toBe('CERT-B-2026-011');
  });
});

describe('issueCertificate', () => {
  const input = {
    existing: [] as Certificate[],
    studentId: 's1',
    studentName: 'Айбек Токтогулов',
    courseId: 'c1',
    courseTitle: 'UI/UX Дизайн',
    progress: base,
    now,
  };

  it('талапка жараша сертификат түзөт', () => {
    const r = issueCertificate(input);
    expect(r.status).toBe('issued');
    if (r.status === 'issued') {
      expect(r.certificate.variant).toBe('red');
      expect(r.certificate.score).toBe(98);
      expect(r.certificate.id).toBe('CERT-R-2026-001');
    }
  });

  it('бир курс үчүн дубликат түзбейт', () => {
    const first = issueCertificate(input);
    if (first.status !== 'issued') throw new Error('setup failed');
    const second = issueCertificate({ ...input, existing: [first.certificate], progress: { ...base, finalTestScore: 70 } });
    expect(second.status).toBe('exists');
    if (second.status === 'exists') {
      // кызыл бар эле, көккө төмөндөтүлбөйт
      expect(second.certificate.variant).toBe('red');
    }
  });

  it('талапка жооп бербеген студентке сертификат берилбейт', () => {
    const r = issueCertificate({ ...input, progress: { ...base, attendancePercent: 10 } });
    expect(r.status).toBe('not_eligible');
  });
});

describe('canEnroll', () => {
  const data: AppData = {
    courses: [
      { id: 'c1', title: 'UI/UX' },
      { id: 'c2', title: 'React Native', prerequisiteCourseId: 'c1' },
      { id: 'c3', title: 'Python' },
    ],
    progress: [],
    enrollments: [{ studentId: 's1', courseId: 'c1', enrolledAt: now.toISOString(), status: 'active' }],
    certificates: [],
  };

  it('учурдагы курс аяктаганга чейин башкага жазылбайт', () => {
    expect(canEnroll({ studentId: 's1', courseId: 'c3', data }).ok).toBe(false);
  });

  it('алдын ала талап аткарылмайынча курска жазылбайт', () => {
    const d = { ...data, enrollments: [] };
    expect(canEnroll({ studentId: 's1', courseId: 'c2', data: d }).ok).toBe(false);
  });

  it('сертификат алгандан кийин кийинки курска жазылат', () => {
    const d: AppData = {
      ...data,
      enrollments: [{ studentId: 's1', courseId: 'c1', enrolledAt: now.toISOString(), status: 'completed' }],
      certificates: [
        {
          id: 'CERT-R-2026-001',
          studentId: 's1',
          studentName: 'Айбек',
          courseId: 'c1',
          courseTitle: 'UI/UX',
          variant: 'red',
          score: 98,
          issuedAt: now.toISOString(),
        },
      ],
    };
    expect(canEnroll({ studentId: 's1', courseId: 'c2', data: d }).ok).toBe(true);
    // аяктаган курска кайра жазылуу мүмкүн эмес
    expect(canEnroll({ studentId: 's1', courseId: 'c1', data: d }).ok).toBe(false);
  });
});
