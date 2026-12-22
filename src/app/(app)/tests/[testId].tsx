import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { getTestStartInfo, startOrResumeAttempt, type TestStartInfo } from '@/db/repository';
import { t } from '@/i18n/ky';
import { Badge, Button, Card, Message } from '@/ui/components';
import { showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';


export default function TestStartScreen() {
  const { testId } = useLocalSearchParams<{ testId: string }>();
  const user = useCurrentUser();
  const router = useRouter();
  const [info, setInfo] = useState<TestStartInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      try {
        setInfo(getTestStartInfo(user, testId));
        setError(null);
      } catch {
        setInfo(null);
        setError(t.common.notFound);
      }
    }, [user, testId]),
  );

  function onStart() {
    try {
      const attempt = startOrResumeAttempt(user, testId);
      router.push(`/quiz/${attempt.id}`);
    } catch (e) {
      showError(e);
    }
  }

  if (error) return <Message text={error} />;
  if (!info) return <Message text={t.common.loading} />;

  const { test, openAttemptId, lastSubmitted } = info;
  const isStudent = user.role === 'student';

  return (
    <>
      <Stack.Screen options={{ title: test.title }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Text style={styles.title}>{test.title}</Text>
          {!!test.description && <Text style={styles.description}>{test.description}</Text>}
          <View style={styles.metaRow}>
            <Text style={styles.meta}>{t.tests.questions(test.questionCount)}</Text>
            <Text style={styles.meta}>
              {test.totalPoints} {t.common.points}
            </Text>
            <Text style={styles.meta}>{t.tests.passing(test.passingScore)}</Text>
          </View>
        </Card>

        {isStudent && lastSubmitted && (
          <Card>
            <Text style={styles.sectionTitle}>{t.tests.lastResult}</Text>
            <View style={styles.resultRow}>
              <Badge
                text={lastSubmitted.passed ? t.result.passed : t.result.failed}
                tone={lastSubmitted.passed ? 'success' : 'danger'}
              />
              <Text style={styles.percent}>{lastSubmitted.percent?.toFixed(0)}%</Text>
            </View>
            <Button
              title={t.tests.viewResult}
              variant="secondary"
              onPress={() => router.push(`/result/${lastSubmitted.id}`)}
            />
          </Card>
        )}

        {isStudent && (
          <Button title={openAttemptId ? t.tests.resume : t.tests.start} onPress={onStart} />
        )}

        {user.role === 'teacher' && (
          <Button title={t.tests.manage} variant="secondary" onPress={() => router.push(`/manage/test/${test.id}`)} />
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing, gap: 12 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  description: { fontSize: 15, color: colors.text, lineHeight: 22 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 },
  meta: { fontSize: 13, color: colors.muted },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  percent: { fontSize: 22, fontWeight: '700', color: colors.text },
});
