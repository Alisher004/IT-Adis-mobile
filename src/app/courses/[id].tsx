import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppData } from '../../data/AppDataProvider';
import { evaluateEligibility, homeworkRatio } from '../../domain/eligibility';
import { canEnroll } from '../../domain/enrollment';
import { CERTIFICATE_RULES } from '../../domain/rules';
import { colors, spacing } from '../../theme';

export default function CourseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, data, student, enroll, requestCertificate } = useAppData();
  const [busy, setBusy] = useState(false);

  if (!ready || !data) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  const course = data.courses.find((c) => c.id === id);
  if (!course) {
    return <Text style={styles.empty}>Курс табылган жок.</Text>;
  }

  const progress = data.progress.find((p) => p.studentId === student.id && p.courseId === course.id);
  const eligibility = progress ? evaluateEligibility(progress) : null;
  const certificate = data.certificates.find(
    (c) => c.studentId === student.id && c.courseId === course.id,
  );
  const enrollment = data.enrollments.find(
    (e) => e.studentId === student.id && e.courseId === course.id,
  );

  // Курс аяктаганда гана кийинки курстар көрсөтүлөт
  const nextCourses = certificate
    ? data.courses.filter(
        (c) => c.id !== course.id && canEnroll({ studentId: student.id, courseId: c.id, data }).ok,
      )
    : [];

  async function onIssue() {
    setBusy(true);
    try {
      const result = await requestCertificate(course!.id);
      if (result.status === 'issued' || result.status === 'exists') {
        router.push(`/certificates/${result.certificate.id}`);
      } else {
        Alert.alert('Сертификат берилбейт', result.reasons.join('\n'));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onEnroll(courseId: string) {
    const result = await enroll(courseId);
    if (!result.ok) Alert.alert('Жазылуу мүмкүн эмес', result.reason);
    else router.replace(`/courses/${courseId}`);
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.title}>{course.title}</Text>
        <Text style={styles.muted}>
          {certificate
            ? 'Курс аяктады'
            : enrollment?.status === 'active'
              ? 'Учурда окуп жатасыз'
              : 'Сиз бул курска жазылган эмессиз'}
        </Text>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Көрсөткүчтөр</Text>
        {progress ? (
          <>
            <Row label="Катышуу" value={`${progress.attendancePercent}%`} />
            <Row label="Финал тести" value={`${progress.finalTestScore}`} />
            <Row
              label="Үй тапшырмалар"
              value={`${progress.homeworkAccepted}/${progress.homeworkRequired} (${Math.round(homeworkRatio(progress) * 100)}%)`}
            />
          </>
        ) : (
          <Text style={styles.muted}>Прогресс маалыматы азырынча жок.</Text>
        )}
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Сертификат</Text>
        {certificate ? (
          <>
            <Text style={styles.muted}>Сертификат бар: {certificate.id}</Text>
            <PrimaryButton
              title="Сертификатты көрүү"
              onPress={() => router.push(`/certificates/${certificate.id}`)}
            />
          </>
        ) : eligibility && eligibility.variant ? (
          <>
            <Text style={styles.muted}>
              {eligibility.variant === 'red'
                ? 'Кызыл сертификатка талаптар аткарылды.'
                : 'Көк сертификатка талаптар аткарылды.'}
            </Text>
            <PrimaryButton title="Сертификат алуу" onPress={onIssue} loading={busy} />
          </>
        ) : (
          <>
            <Text style={styles.muted}>Сертификат үчүн талаптар толук эмес:</Text>
            {(eligibility?.reasons ?? ['Прогресс маалыматы жок.']).map((r) => (
              <Text key={r} style={styles.reason}>• {r}</Text>
            ))}
          </>
        )}
      </Card>

      {nextCourses.length > 0 && (
        <Card>
          <Text style={styles.sectionTitle}>Кийинки курска жазылуу</Text>
          {nextCourses.map((c) => (
            <View key={c.id} style={styles.nextRow}>
              <Text style={[styles.muted, styles.nextTitle]}>{c.title}</Text>
              <PrimaryButton title="Жазылуу" onPress={() => onEnroll(c.id)} />
            </View>
          ))}
        </Card>
      )}

      <Text style={styles.footnote}>
        Эрежелер: катышуу {CERTIFICATE_RULES.minAttendancePercent}%+, тест {CERTIFICATE_RULES.minFinalTestScore}+.
        Кызыл — тест {CERTIFICATE_RULES.redMinFinalTestScore}+ жана бардык үй тапшырма.
      </Text>
    </ScrollView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg },
  empty: { color: colors.text, padding: spacing.lg, backgroundColor: colors.bg, flex: 1 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: spacing.xs },
  muted: { color: colors.textMuted, fontSize: 14 },
  value: { color: colors.text, fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  reason: { color: colors.warn, fontSize: 14 },
  nextRow: { gap: spacing.sm, paddingVertical: spacing.sm },
  nextTitle: { fontWeight: '700', color: colors.text },
  footnote: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
});
