import { Redirect, useLocalSearchParams } from "expo-router";

export default function LegacyCourseRedirect() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const courseId = Array.isArray(id) ? id[0] : id;

  if (!courseId) {
    return <Redirect href="/courses" />;
  }

  return (
    <Redirect
      href={{ pathname: "/courses/[courseId]", params: { courseId } } as never}
    />
  );
}
