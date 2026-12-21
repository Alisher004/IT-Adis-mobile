import { useLocalSearchParams } from "expo-router";

import { RoleGuard } from "@/components/layout/RoleGuard";
import TeacherLessonsManager from "@/features/courses/components/TeacherLessonsManager";

export default function TeacherCourseLessonsScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  if (!courseId) return null;

  return (
    <RoleGuard allowedRoles={["teacher"]}>
      <TeacherLessonsManager courseId={courseId} />
    </RoleGuard>
  );
}
