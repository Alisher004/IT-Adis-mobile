import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, Pressable } from 'react-native';
import { useRequiredUser } from '../auth/AuthContext';
import { getAttempt } from '../data/attemptsRepo';
import { describeAnswer, describeCorrect } from '../domain/describe';
import { formatDateTime } from '../format';
import { colors, radius, spacing } from '../theme';
import type { Attempt } from '../types';

export function ResultScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const user = useRequiredUser();
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    // getAttempt user_id боюнча чектелет: башка колдонуучунун натыйжасы табылбайт
    getAttempt(user.id, attemptId).then((a) => {
      if (!active) return;
      if (a) setAttempt(a);
      else setMissing(true);
    });
    return () => {
      active = false;
    };
  }, [attemptId, user.id]);

  if (missing) return <Text style={styles.empty}>Натыйжа табылган жок</Text>;
  if (!attempt || !attempt.score) return <ActivityIndicator style={styles.loader} color={colors.primary} />;

  const { score, testSnapshot: test } = attempt;
  const questionById = new Map(test.questions.map((q) => [q.id, q]));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.summary, score.passed ? styles.passBg : styles.failBg]}>
        <Text style={styles.testTitle}>{test.title}</Text>
        <Text style={styles.percent}>{score.percent}%</Text>
        <Text style={styles.points}>
          {score.earned} / {score.maxPoints} упай
        </Text>
        <View style={[styles.badge, score.passed ? styles.badgePass : styles.badgeFail]}>
          <Text style={styles.badgeText}>{score.passed ? 'Өттү' : 'Өтө алган жок'}</Text>
        </View>
        {attempt.status === 'expired' && (
          <Text style={styles.note}>Убакыт бүтүп калгандыктан тест автоматтык түрдө тапшырылды.</Text>
        )}
        <Text style={styles.note}>Тапшырылган: {formatDateTime(attempt.submittedAt)}</Text>
      </View>

      <Text style={styles.sectionTitle}>Суроолор боюнча</Text>
      {score.results.map((result, i) => {
        const question = questionById.get(result.questionId);
        if (!question) return null;
        return (
          <View key={result.questionId} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewIndex}>{i + 1}-суроо</Text>
              <Text style={[styles.reviewStatus, result.correct ? styles.ok : styles.bad]}>
                {result.correct ? `✓ +${result.earned}` : '✗ 0'} / {result.maxPoints}
              </Text>
            </View>
            <Text style={styles.reviewPrompt}>{question.prompt}</Text>
            <Text style={styles.reviewLine}>
              Сиздин жооп: <Text style={styles.bold}>{describeAnswer(question, attempt.answers[question.id])}</Text>
            </Text>
            {!result.correct && (
              <Text style={styles.reviewLine}>
                Туура жооп: <Text style={styles.bold}>{describeCorrect(question)}</Text>
              </Text>
            )}
          </View>
        );
      })}

      <Pressable style={styles.button} onPress={() => router.replace('/')}>
        <Text style={styles.buttonText}>Тесттерге кайтуу</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.muted },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg },
  summary: { borderRadius: 18, padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  passBg: { backgroundColor: colors.successSoft },
  failBg: { backgroundColor: colors.dangerSoft },
  testTitle: { fontSize: 16, fontWeight: '600', color: colors.text },
  percent: { fontSize: 48, fontWeight: '800', color: colors.text },
  points: { fontSize: 16, color: colors.muted },
  badge: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  badgePass: { backgroundColor: colors.success },
  badgeFail: { backgroundColor: colors.danger },
  badgeText: { color: '#FFFFFF', fontWeight: '700' },
  note: { color: colors.muted, fontSize: 12, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: spacing.md },
  reviewCard: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewIndex: { color: colors.primary, fontWeight: '700' },
  reviewStatus: { fontWeight: '700' },
  ok: { color: colors.success },
  bad: { color: colors.danger },
  reviewPrompt: { color: colors.text, fontSize: 15 },
  reviewLine: { color: colors.muted, fontSize: 14 },
  bold: { color: colors.text, fontWeight: '600' },
  button: { backgroundColor: colors.primary, borderRadius: radius, paddingVertical: 14, alignItems: 'center', marginTop: spacing.md },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
