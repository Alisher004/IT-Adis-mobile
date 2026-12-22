import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { getAttemptSession, saveAnswer, submitAttempt, type AttemptSession } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { AnswerMap, PublicQuestion } from '@/types';
import { Button, Card, Message, ProgressBar } from '@/ui/components';
import { describeError, showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function QuizScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const user = useCurrentUser();
  const router = useRouter();

  // Попытка читается один раз при открытии экрана: данные берутся из базы, а не из клиентского кэша.
  const [loaded] = useState<{ session: AttemptSession | null; error: string | null }>(() => {
    try {
      return { session: getAttemptSession(user, attemptId), error: null };
    } catch (e) {
      return { session: null, error: describeError(e) };
    }
  });
  const [answers, setAnswers] = useState<AnswerMap>(() => loaded.session?.answers ?? {});
  const [index, setIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const session = loaded.session;
  const error = loaded.error;

  // Уже сданную попытку не редактируем: показываем её результат.
  if (session?.attempt.submittedAt) return <Redirect href={`/result/${attemptId}`} />;
  if (error) return <Message text={error} />;
  if (!session) return <Message text={t.common.loading} />;

  const questions = session.questions;
  const total = questions.length;
  if (total === 0) return <Message text={t.quiz.noQuestions} />;

  const current: PublicQuestion = questions[Math.min(index, total - 1)];
  const selectedIds = answers[current.id] ?? [];

  function toggleOption(question: PublicQuestion, optionId: string) {
    const previous = answers[question.id] ?? [];
    let next: string[];
    if (question.type === 'single') {
      next = [optionId];
    } else {
      next = previous.includes(optionId) ? previous.filter((id) => id !== optionId) : [...previous, optionId];
    }

    // Сохраняем сразу: если приложение закроют, прогресс останется в базе.
    try {
      saveAnswer(user, attemptId, question.id, next);
      setAnswers((prev) => ({ ...prev, [question.id]: next }));
    } catch (e) {
      showError(e);
    }
  }

  function doSubmit() {
    setSubmitting(true);
    try {
      submitAttempt(user, attemptId);
      router.replace(`/result/${attemptId}`);
    } catch (e) {
      showError(e);
      setSubmitting(false);
    }
  }

  function onSubmit() {
    const unanswered = questions.filter((q) => (answers[q.id] ?? []).length === 0).length;
    if (unanswered === 0) {
      doSubmit();
      return;
    }
    Alert.alert(t.quiz.submit, t.quiz.unanswered(unanswered), [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.quiz.confirm, onPress: doSubmit },
    ]);
  }

  const isLast = index === total - 1;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: session.test.title }} />

      <View style={styles.header}>
        <Text style={styles.counter}>{t.quiz.counter(index + 1, total)}</Text>
        <ProgressBar value={(index + 1) / total} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Card>
          <Text style={styles.typeHint}>
            {current.type === 'single' ? t.quiz.single : t.quiz.multiple} · {current.points} {t.common.points}
          </Text>
          <Text style={styles.questionText}>{current.text}</Text>
        </Card>

        {current.options.map((option) => {
          const selected = selectedIds.includes(option.id);
          return (
            <Pressable
              key={option.id}
              onPress={() => toggleOption(current, option.id)}
              accessibilityRole={current.type === 'single' ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <View
                style={[
                  styles.marker,
                  current.type === 'multiple' && styles.markerSquare,
                  selected && styles.markerOn,
                ]}
              />
              <Text style={styles.optionText}>{option.text}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <Button
            title={t.quiz.prev}
            variant="secondary"
            disabled={index === 0}
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
          />
        </View>
        <View style={styles.footerItem}>
          {isLast ? (
            <Button title={t.quiz.submit} variant="danger" disabled={submitting} onPress={onSubmit} />
          ) : (
            <Button title={t.quiz.next} onPress={() => setIndex((i) => Math.min(total - 1, i + 1))} />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: spacing, gap: 8 },
  counter: { fontSize: 14, fontWeight: '600', color: colors.muted },
  body: { padding: spacing, paddingTop: 0, gap: 10 },
  typeHint: { fontSize: 13, color: colors.blue, fontWeight: '600' },
  questionText: { fontSize: 18, fontWeight: '600', color: colors.text, lineHeight: 26 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: spacing,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionSelected: { borderColor: colors.blue, backgroundColor: colors.blueBg },
  marker: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.muted,
  },
  markerSquare: { borderRadius: 4 },
  markerOn: { borderColor: colors.blue, backgroundColor: colors.blue },
  optionText: { flex: 1, fontSize: 16, color: colors.text },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: spacing,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
  },
  footerItem: { flex: 1 },
});
