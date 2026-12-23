import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { listTests } from '../data/testsRepo';
import { formatMinutes } from '../format';
import { colors, radius, spacing } from '../theme';
import type { Test } from '../types';

export function TestListScreen() {
  const [tests, setTests] = useState<Test[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listTests()
        .then((list) => active && setTests(list))
        .catch((e: unknown) => active && setError(String(e)));
      return () => {
        active = false;
      };
    }, []),
  );

  if (error) return <Text style={styles.error}>{error}</Text>;
  if (!tests) return <ActivityIndicator style={styles.loader} color={colors.primary} />;
  if (tests.length === 0) return <Text style={styles.empty}>Тесттер азырынча жок</Text>;

  return (
    <FlatList
      data={tests}
      keyExtractor={(t) => t.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <Pressable style={styles.card} onPress={() => router.push(`/test/${item.id}`)}>
          <Text style={styles.title}>{item.title}</Text>
          <View style={styles.meta}>
            <Text style={styles.metaText}>{item.questions.length} суроо</Text>
            <Text style={styles.metaText}>{formatMinutes(item.timeLimitSec)}</Text>
            <Text style={styles.metaText}>Өтүү: {item.passScore}%</Text>
          </View>
          {item.description ? <Text style={styles.desc}>{item.description}</Text> : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  empty: { textAlign: 'center', marginTop: spacing.xl, color: colors.muted },
  error: { color: colors.danger, padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  meta: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
  metaText: { color: colors.muted, fontSize: 13 },
  desc: { color: colors.text, fontSize: 14 },
});
