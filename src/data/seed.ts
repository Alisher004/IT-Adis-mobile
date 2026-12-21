import type { AppData, Student } from '../domain/types';

/** Азырынча демо колдонуучу. Backend кошулганда ордун API жоопторуна бошотуңуз. */
export const CURRENT_STUDENT: Student = { id: 's1', name: 'Айбек Токтогулов' };

export const seedData: AppData = {
  courses: [
    { id: 'c1', title: 'UI/UX Дизайн (Figma & Mobile)' },
    { id: 'c2', title: 'React Native (Expo)', prerequisiteCourseId: 'c1' },
    { id: 'c3', title: 'Python негиздери' },
  ],
  progress: [
    {
      studentId: 's1',
      courseId: 'c1',
      attendancePercent: 96,
      finalTestScore: 98,
      homeworkAccepted: 6,
      homeworkRequired: 6,
    },
  ],
  enrollments: [
    { studentId: 's1', courseId: 'c1', enrolledAt: '2026-09-02T00:00:00.000Z', status: 'active' },
  ],
  certificates: [],
};
