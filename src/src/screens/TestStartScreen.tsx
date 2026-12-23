import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { startOrResumeAttempt, listAttempts } from '../data/attemptsRepo';
import { getTest } from '../data/testsRepo';
import { useRequiredUser } from '../auth/AuthContext';
import { formatDateTime, formatMinutes } from '../format';
import { colors, radius, spacing, typeLabels } from '../theme';
import type { Attempt, Test } from '../types';

type Tab = 'intro' | 'questions' | 'summary';

const TABS: { key: Tab; label: string }[] = [
  { key: 'intro', label: 'Киришүү' },
  { key: 'questions', label: 'Суроолор' },
  { key: 'summary', label: 'Жыйынтык' },
];

export function TestStartScreen() {
  const { id: testId } = useLocalSearchParams<{ id: string }>();
  const user = useRequiredUser();

  const [test, setTest] = useState<Test | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [tab, setTab] = useState<Tab>('intro');
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getTest(testId), listAttempts(user.id, testId)]).then(([t, a]) => {
        if (active) {
          setTest(t);
          setAttempts(a);
        }
      });
      return () => {
        active = false;
      };
    }, [testId, user.id]),
  );

  if (!test) return <ActivityIndicator style={styles.loader} color={colors.primary} />;

  const inProgress = attempts.find((a) => a.status === 'in_progress');
  const finished = attempts.filter((a) => a.status !== 'in_progress');
  const best = finished.reduce((max, a) => Math.max(max, a.score?.percent ?? 0), 0);
  const last = finished[0];

  const start = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const attempt = await startOrResumeAttempt(user.id, test);
      router.push(`/take/${attempt.id}`);
    } catch (e) {
      Alert.alert('Катаа', String(e));
    } finally {
      setBusy(false);
    }
  };

  const buttonText = inProgress ? 'Улантуу' : finished.length > 0 ? 'Кайра тапшыруу' : 'Тестти баштоо';

  return (
    <View style={styles.container}>
      <View style={styles.segment}>
        {TABS.map((t) => (
          <Pressable key={t.key} onPress={() => setTab(t.key)} style={[styles.segmentItem, tab === t.key && styles.segmentActive]}>
            <Text style={[styles.segmentText, tab === t.key && styles.segmentTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'intro' && (
          <>
            <Text style={styles.title}>{test.title}</Text>
            {test.description ? <Text style={styles.text}>{test.description}</Text> : null}
            <View style={styles.statsRow}>
              <Stat label="Суроо" value={String(test.questions.length)} />
              <Stat label="Убакыт" value={formatMinutes(test.timeLimitSec)} />
              <Stat label="Өтүү" value={`${test.passScore}%`} />
            </View>
            <Text style={styles.text}>
              Жоопторуңуз ар бир суроодон кийин автоматтык түрдө сакталат. Таймер баштаганда эле иштей баштайт.
            </Text>
          </>
        )}

        {tab === 'questions' && (
          <>
            {test.questions.map((q, i) => (
              <View key={q.id} style={styles.qRow}>
                <Text style={styles.qIndex}>{i + 1}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.qPrompt}>{q.prompt}</Text>
                  <Text style={styles.qMeta}>
                    {typeLabels[q.type]} • {q.points} упай
                  </Text>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'summary' && (
          <>
            <View style={styles.statsRow}>
              <Stat label="Аракет" value={String(finished.length)} />
              <Stat label="Эң жогорку" value={finished.length ? `${best}%` : '—'} />
            </View>
            {last ? (
              <View style={styles.lastCard}>
                <Text style={styles.lastTitle}>Акыркы аракет</Text>
                <Text style={styles.text}>
                  {formatDateTime(last.submittedAt)} • {last.score?.percent ?? 0}% •{' '}
                  {last.score?.passed ? 'Өттү' : 'Өтө алган жок'}
                </Text>
                <Pressable onPress={() => router.push(`/result/${last.id}`)}>
                  <Text style={styles.link}>Толук натыйжаны көрүү</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.text}>Бул тест боюнча азырынча аракет жок.</Text>
            )}
          </>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={[styles.primary, busy && styles.disabled]} disabled={busy} onPress={start}>
          <Text style={styles.primaryText}>{buttonText}</Text>
        </Pressable>
      </View>
    </View>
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

const styles = StyleSheet.create({
  loader: { flex: 1 },
  container: { flex: 1, backgroundColor: colors.bg },
  segment: {
    flexDirection: 'row',
    margin: spacing.lg,
    padding: 4,
    borderRadius: radius,
    backgroundColor: '#EEF2F8',
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentItem: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.muted, fontWeight: '600' },
  segmentTextActive: { color: '#FFFFFF' },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  text: { color: colors.text, fontSize: 15, lineHeight: 22 },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
  },
  statValue: { fontSize: 18, fontWeight: '700', color: colors.primary },
  statLabel: { color: colors.muted, fontSize: 12 },
  qRow: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  qIndex: { color: colors.primary, fontWeight: '800', width: 24 },
  qPrompt: { color: colors.text, fontSize: 15 },
  qMeta: { color: colors.muted, fontSize: 12 },
  lastCard: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  lastTitle: { fontWeight: '700', color: colors.text },
  link: { color: colors.primary, fontWeight: '600' },
  footer: { padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card },
  primary: { backgroundColor: colors.primary, borderRadius: radius, paddingVertical: 14, alignItems: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.6 },
});
