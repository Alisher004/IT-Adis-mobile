import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRequiredUser } from '../auth/AuthContext';
import { finishAttempt, getAttempt, saveDraft } from '../data/attemptsRepo';
import { QuestionView } from '../components/QuestionView';
import { isAnswered } from '../domain/scoring';
import { formatClock, remainingSeconds } from '../domain/timer';
import { colors, radius, spacing } from '../theme';
import type { AnswerValue, Answers, Attempt } from '../types';

/** Жооп өзгөргөндөн кийин канча мс өткөндө драфт сакталат */
const SAVE_DEBOUNCE_MS = 600;

export function TakeTestScreen() {
  const navigation = useNavigation();
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>();
  const user = useRequiredUser();

  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const answersRef = useRef<Answers>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const submittingRef = useRef(false);
  /** true болгондо экран жабылганда ырастоо суралбайт (тапшырылды же ырастады) */
  const leavingRef = useRef(false);

  const persistDraft = () =>
    saveDraft(user.id, attemptId, answersRef.current)
      .then(() => setSaveError(false))
      .catch(() => setSaveError(true));

  // Аракетти жүктөө. Эгер ал мурунтан бүтүп калса, натыйжага багыттайт.
  useEffect(() => {
    let active = true;
    getAttempt(user.id, attemptId).then((a) => {
      if (!active) return;
      if (!a) {
        leavingRef.current = true;
        Alert.alert('Катаа', 'Аракет табылган жок');
        navigation.goBack();
        return;
      }
      if (a.status !== 'in_progress') {
        leavingRef.current = true;
        router.replace(`/result/${a.id}`);
        return;
      }
      answersRef.current = a.answers;
      setAnswers(a.answers);
      setAttempt(a);
    });
    return () => {
      active = false;
    };
  }, [navigation, attemptId, user.id]);

  // Таймер үчүн секунд сайын жаңыртуу
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const submit = useCallback(
    async (expired: boolean) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      setSubmitting(true);
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        saveTimer.current = null;
      }
      try {
        const finished = await finishAttempt(user.id, attemptId, answersRef.current, expired);
        leavingRef.current = true;
        router.replace(`/result/${finished.id}`);
      } catch {
        submittingRef.current = false;
        setSubmitting(false);
        Alert.alert('Катаа', 'Тапшыруу ишке ашкан жок. Кайра аракет кылыңыз.');
      }
    },
    [navigation, attemptId, user.id],
  );

  const limitSec = attempt?.testSnapshot.timeLimitSec ?? null;
  const remaining =
    attempt && limitSec !== null ? remainingSeconds(attempt.startedAt, limitSec, now) : null;

  // Убакыт бүтсө автоматтык тапшыруу
  useEffect(() => {
    if (remaining === 0) void submit(true);
  }, [remaining, submit]);

  // Артка басканда же жаптырганда ырастоо. Жоопторду сактайбыз.
  useEffect(() => {
    return navigation.addListener('beforeRemove', (e) => {
      if (leavingRef.current) return;
      e.preventDefault();
      Alert.alert('Тесттен чыгасызбы?', 'Жоопторуңуз сакталат, бирок таймер токтобойт.', [
        { text: 'Калуу', style: 'cancel' },
        {
          text: 'Чыгуу',
          style: 'destructive',
          onPress: () => {
            leavingRef.current = true;
            if (saveTimer.current) {
              clearTimeout(saveTimer.current);
              saveTimer.current = null;
            }
            void persistDraft();
            navigation.dispatch(e.data.action);
          },
        },
      ]);
    });
    // persistDraft ушул маанилерден гана көз каранды
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, attemptId, user.id]);

  const onAnswer = (questionId: string, value: AnswerValue) => {
    const next = { ...answersRef.current, [questionId]: value };
    answersRef.current = next;
    setAnswers(next);

    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void persistDraft();
    }, SAVE_DEBOUNCE_MS);
  };

  if (!attempt) return <ActivityIndicator style={styles.loader} color={colors.primary} />;

  const { testSnapshot: test } = attempt;
  const answeredCount = test.questions.filter((q) => isAnswered(q, answers[q.id])).length;
  const unanswered = test.questions.length - answeredCount;

  const confirmSubmit = () => {
    Alert.alert(
      'Тестти тапшырасызбы?',
      unanswered > 0 ? `Жообу жок суроолор: ${unanswered}` : 'Бардык суроолорго жооп берилди.',
      [
        { text: 'Жок', style: 'cancel' },
        { text: 'Тапшыруу', onPress: () => void submit(false) },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <View style={styles.timer}>
          <Text style={styles.timerText}>
            {remaining !== null ? formatClock(remaining) : 'Чектөөсүз'}
          </Text>
        </View>
        <View style={styles.progress}>
          <Text style={styles.progressText}>
            {answeredCount}/{test.questions.length}
          </Text>
          {saveError && <Text style={styles.saveError}>Сакталган жок</Text>}
        </View>
      </View>

      <FlatList
        data={test.questions}
        keyExtractor={(q) => q.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={<Text style={styles.title}>{test.title}</Text>}
        renderItem={({ item, index }) => (
          <QuestionView
            index={index}
            total={test.questions.length}
            question={item}
            value={answers[item.id]}
            onChange={(v) => onAnswer(item.id, v)}
          />
        )}
      />

      <View style={styles.footer}>
        <Pressable style={[styles.submit, submitting && styles.disabled]} disabled={submitting} onPress={confirmSubmit}>
          <Text style={styles.submitText}>{submitting ? 'Тапшырылууда…' : 'Тестти тапшыруу'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.bg, paddingTop: 48 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2F8',
  },
  backText: { fontSize: 20, color: colors.text },
  timer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  timerText: { fontSize: 18, fontWeight: '700', color: colors.primary, fontVariant: ['tabular-nums'] },
  progress: { alignItems: 'flex-end', minWidth: 60 },
  progressText: { fontWeight: '700', color: colors.text },
  saveError: { color: colors.danger, fontSize: 11 },
  list: { padding: spacing.lg, gap: spacing.lg },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  submit: { backgroundColor: colors.success, borderRadius: radius, paddingVertical: 14, alignItems: 'center' },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.6 },
});
