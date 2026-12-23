import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRequiredUser } from '../auth/AuthContext';
import { listAttempts } from '../data/attemptsRepo';
import { formatDateTime } from '../format';
import { colors, radius, spacing } from '../theme';
import type { Attempt } from '../types';

/** Колдонуучунун гана аракеттери (user_id боюнча). */
export function HistoryScreen() {
  const user = useRequiredUser();
  const [attempts, setAttempts] = useState<Attempt[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listAttempts(user.id).then((list) => {
        if (active) setAttempts(list);
      });
      return () => {
        active = false;
      };
    }, [user.id]),
  );

  if (attempts.length === 0) {
    return <Text style={styles.empty}>Аракеттер тарыхы азырынча бош</Text>;
  }

  return (
    <FlatList
      data={attempts}
      keyExtractor={(a) => a.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => {
        const inProgress = item.status === 'in_progress';
        const onPress = () => router.push(inProgress ? `/take/${item.id}` : `/result/${item.id}`);

        return (
          <Pressable style={styles.card} onPress={onPress}>
            <View style={styles.row}>
              <Text style={styles.title} numberOfLines={1}>
                {item.testSnapshot.title}
              </Text>
              {inProgress ? (
                <Text style={styles.progress}>Улантуу</Text>
              ) : (
                <Text style={[styles.score, item.score?.passed ? styles.ok : styles.bad]}>
                  {item.score?.percent ?? 0}%
                </Text>
              )}
            </View>
            <Text style={styles.meta}>
              {formatDateTime(item.startedAt)}
              {item.status === 'expired' ? ' • Убакыт бүттү' : ''}
              {!inProgress ? (item.score?.passed ? ' • Өттү' : ' • Өтө алган жок') : ''}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.muted },
  list: { padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  score: { fontSize: 16, fontWeight: '800' },
  progress: { color: colors.primary, fontWeight: '700' },
  ok: { color: colors.success },
  bad: { color: colors.danger },
  meta: { color: colors.muted, fontSize: 12 },
});
