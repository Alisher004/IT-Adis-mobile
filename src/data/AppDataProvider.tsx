import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { AppData, Enrollment, Student } from '../domain/types';
import { issueCertificate, type IssueResult } from '../domain/certificates';
import { canEnroll, type EnrollmentCheck } from '../domain/enrollment';
import { CURRENT_STUDENT } from './seed';
import { loadData, saveData } from './store';

interface AppDataContextValue {
  ready: boolean;
  data: AppData | null;
  student: Student;
  enroll: (courseId: string) => Promise<EnrollmentCheck>;
  requestCertificate: (courseId: string) => Promise<IssueResult>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [ready, setReady] = useState(false);
  // Бардык жазуу операциялары ырааттуу иштейт: кош басуу дубликат бербейт.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    loadData().then((loaded) => {
      setData(loaded);
      setReady(true);
    });
  }, []);

  /** Сактагычтан жаңы абалды окуп, өзгөртүп, сактайт. */
  const runExclusive = useCallback(<T,>(
    mutate: (current: AppData) => { next: AppData; result: T },
  ): Promise<T> => {
    const task = queue.current.then(async () => {
      const current = await loadData();
      const { next, result } = mutate(current);
      if (next !== current) {
        await saveData(next);
        setData(next);
      }
      return result;
    });
    queue.current = task.catch(() => undefined);
    return task;
  }, []);

  const enroll = useCallback(
    (courseId: string) =>
      runExclusive<EnrollmentCheck>((current) => {
        const check = canEnroll({ studentId: CURRENT_STUDENT.id, courseId, data: current });
        if (!check.ok) return { next: current, result: check };
        const enrollment: Enrollment = {
          studentId: CURRENT_STUDENT.id,
          courseId,
          enrolledAt: new Date().toISOString(),
          status: 'active',
        };
        return {
          next: { ...current, enrollments: [...current.enrollments, enrollment] },
          result: check,
        };
      }),
    [runExclusive],
  );

  const requestCertificate = useCallback(
    (courseId: string) =>
      runExclusive<IssueResult>((current) => {
        const course = current.courses.find((c) => c.id === courseId);
        const progress = current.progress.find(
          (p) => p.studentId === CURRENT_STUDENT.id && p.courseId === courseId,
        );
        if (!course || !progress) {
          return {
            next: current,
            result: { status: 'not_eligible', reasons: ['Прогресс маалыматы табылган жок.'] },
          };
        }

        const result = issueCertificate({
          existing: current.certificates,
          studentId: CURRENT_STUDENT.id,
          studentName: CURRENT_STUDENT.name,
          courseId,
          courseTitle: course.title,
          progress,
          now: new Date(),
        });

        if (result.status !== 'issued') {
          return { next: current, result };
        }

        return {
          next: {
            ...current,
            certificates: [...current.certificates, result.certificate],
            enrollments: current.enrollments.map((e) =>
              e.studentId === CURRENT_STUDENT.id && e.courseId === courseId
                ? { ...e, status: 'completed' as const }
                : e,
            ),
          },
          result,
        };
      }),
    [runExclusive],
  );

  return (
    <AppDataContext.Provider
      value={{ ready, data, student: CURRENT_STUDENT, enroll, requestCertificate }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData AppDataProvider ичинде гана колдонулат.');
  return ctx;
}
