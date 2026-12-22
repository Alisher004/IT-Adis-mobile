import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { getAttemptResult } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { AttemptResult, QuestionReview } from '@/types';
import { Badge, Button, Card, Message } from '@/ui/components';
import { describeError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function ResultScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const user = useCurrentUser();
  const router = useRouter();
  const [loaded] = useState<{ result: AttemptResult | null; error: string | null }>(() => {
    try {
      return { result: getAttemptResult(user, attemptId), error: null };
    } catch (e) {
      return { result: null, error: describeError(e) };
    }
  });
  const result = loaded.result;
  const error = loaded.error;

  if (error) return <Message text={error} />;
  if (!result) return <Message text={t.common.loading} />;

  const { attempt, testTitle, passingScore, review } = result;
  const earned = attempt.earnedPoints ?? 0;
  const total = attempt.totalPoints ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: t.result.title }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Card>
          <Text style={styles.testTitle}>{testTitle}</Text>
          <Badge text={attempt.passed ? t.result.passed : t.result.failed} tone={attempt.passed ? 'success' : 'danger'} />
          <View style={styles.summaryRow}>
            <Stat label={t.result.score} value={`${earned} / ${total}`} />
            <Stat label={t.result.percent} value={`${attempt.percent ?? 0}%`} />
            <Stat label={t.result.passingScore} value={`${passingScore}%`} />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>{t.result.review}</Text>
        {review.map((item, index) => (
          <QuestionReviewCard key={item.questionId} index={index + 1} item={item} />
        ))}

        <Button title={t.result.toTests} variant="secondary" onPress={() => router.replace('/tests')} />
      </ScrollView>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuestionReviewCard({ index, item }: { index: number; item: QuestionReview }) {
  const answered = item.selectedIds.length > 0;
  const correct = item.earned > 0;
  return (
    <Card>
      <View style={styles.questionHeader}>
        <Text style={styles.questionNumber}>{index}.</Text>
        <Badge text={correct ? t.result.correct : t.result.wrong} tone={correct ? 'success' : 'danger'} />
      </View>
      <Text style={styles.questionText}>{item.text}</Text>
      {!answered && <Text style={styles.muted}>{t.result.noAnswer}</Text>}
      {item.options.map((option) => {
        const selected = item.selectedIds.includes(option.id);
        const highlight = option.isCorrect
          ? { borderColor: colors.success, backgroundColor: colors.successBg }
          : selected
            ? { borderColor: colors.red, backgroundColor: colors.dangerBg }
            : null;
        return (
          <View key={option.id} style={[styles.option, highlight]}>
            <Text style={styles.optionText}>{option.text}</Text>
            {selected && <Text style={styles.tag}>{t.result.yourAnswer}</Text>}
            {option.isCorrect && <Text style={[styles.tag, styles.tagCorrect]}>{t.result.correctAnswer}</Text>}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing, gap: 12 },
  testTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 4 },
  questionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  questionNumber: { fontSize: 15, fontWeight: '700', color: colors.muted },
  questionText: { fontSize: 16, fontWeight: '600', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  option: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  optionText: { fontSize: 15, color: colors.text },
  tag: { fontSize: 12, color: colors.red, fontWeight: '600' },
  tagCorrect: { color: colors.success },
});
