import { router } from 'expo-router';
import { Alert, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '../components/Card';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppData } from '../data/AppDataProvider';
import { canEnroll } from '../domain/enrollment';
import { colors, radius, spacing } from '../theme';

export default function CoursesScreen() {
  const { ready, data, student, enroll } = useAppData();

  if (!ready || !data) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  async function onEnroll(courseId: string) {
    const result = await enroll(courseId);
    if (!result.ok) {
      Alert.alert('Жазылуу мүмкүн эмес', result.reason);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Салам, {student.name}</Text>

      {data.courses.map((course) => {
        const check = canEnroll({ studentId: student.id, courseId: course.id, data });
        const enrollment = data.enrollments.find(
          (e) => e.studentId === student.id && e.courseId === course.id,
        );
        const certified = data.certificates.some(
          (c) => c.studentId === student.id && c.courseId === course.id,
        );

        const status = certified
          ? 'Сертификат алынды'
          : enrollment?.status === 'active'
            ? 'Учурда окуп жатасыз'
            : check.ok
              ? 'Жазылууга даяр'
              : check.reason;

        return (
          <Card key={course.id} borderColor={enrollment?.status === 'active' ? colors.accent : undefined}>
            <Text style={styles.courseTitle}>{course.title}</Text>
            <Text style={styles.status}>{status}</Text>

            <View style={styles.row}>
              <Pressable
                onPress={() => router.push(`/courses/${course.id}`)}
                style={({ pressed }) => [styles.linkButton, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.linkText}>Ачуу</Text>
              </Pressable>
              {check.ok && (
                <View style={styles.enrollWrap}>
                  <PrimaryButton title="Жазылуу" onPress={() => onEnroll(course.id)} />
                </View>
              )}
            </View>
          </Card>
        );
      })}

      <Pressable
        onPress={() => router.push('/certificates')}
        style={({ pressed }) => [styles.certLink, pressed && { opacity: 0.8 }]}
      >
        <Text style={styles.certLinkText}>Менин сертификаттарым →</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg, flexGrow: 1 },
  greeting: { color: colors.text, fontSize: 22, fontWeight: '800', marginBottom: spacing.xs },
  courseTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  status: { color: colors.textMuted, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  linkButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  linkText: { color: colors.text, fontWeight: '700' },
  enrollWrap: { flex: 1 },
  certLink: { alignItems: 'center', paddingVertical: spacing.lg },
  certLinkText: { color: colors.accent, fontWeight: '700', fontSize: 15 },
});
