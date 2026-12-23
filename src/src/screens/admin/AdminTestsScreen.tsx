import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { canManageTests, useRequiredUser } from '../../auth/AuthContext';
import { deleteTest, listTests } from '../../data/testsRepo';
import { formatMinutes } from '../../format';
import { colors, radius, spacing } from '../../theme';
import type { Test } from '../../types';

/** Мугалим/админ үчүн: тесттерди кошуу, түзөтүү, өчүрүү. */
export function AdminTestsScreen() {
  const user = useRequiredUser();
  const allowed = canManageTests(user.role);
  const [tests, setTests] = useState<Test[] | null>(null);

  const load = useCallback(() => {
    listTests()
      .then(setTests)
      .catch((e: unknown) => Alert.alert('Катаа', String(e)));
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (allowed) load();
    }, [allowed, load]),
  );

  if (!allowed) {
    return <Text style={styles.denied}>Бул бөлүмгө мугалим же админ гана кире алат.</Text>;
  }
  if (!tests) return <ActivityIndicator style={styles.loader} color={colors.primary} />;

  const confirmDelete = (test: Test) => {
    Alert.alert(
      'Тестти өчүрөсүзбү?',
      `"${test.title}" жана анын суроолору өчүрүлөт. Студенттердин аракеттеринин тарыхы сакталып калат.`,
      [
        { text: 'Жок', style: 'cancel' },
        {
          text: 'Өчүрүү',
          style: 'destructive',
          onPress: () => {
            deleteTest(test.id)
              .then(load)
              .catch((e: unknown) => Alert.alert('Катаа', String(e)));
          },
        },
      ],
    );
  };

  return (
    <FlatList
      data={tests}
      keyExtractor={(t) => t.id}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        <Pressable style={styles.primary} onPress={() => router.push('/editor')}>
          <Text style={styles.primaryText}>+ Жаңы тест</Text>
        </Pressable>
      }
      ListEmptyComponent={<Text style={styles.empty}>Тесттер жок</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.meta}>
            {item.questions.length} суроо • {formatMinutes(item.timeLimitSec)} • Өтүү: {item.passScore}%
          </Text>
          <View style={styles.actions}>
            <Pressable onPress={() => router.push(`/editor?testId=${item.id}`)} style={styles.action}>
              <Text style={styles.actionText}>Өзгөртүү</Text>
            </Pressable>
            <Pressable onPress={() => confirmDelete(item)} style={styles.action}>
              <Text style={[styles.actionText, styles.danger]}>Өчүрүү</Text>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  denied: { padding: spacing.xl, textAlign: 'center', color: colors.muted },
  list: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg },
  primary: { backgroundColor: colors.primary, borderRadius: radius, paddingVertical: 14, alignItems: 'center', marginBottom: spacing.sm },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: spacing.xl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { color: colors.muted, fontSize: 13 },
  actions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
  action: { paddingVertical: 4 },
  actionText: { color: colors.primary, fontWeight: '600' },
  danger: { color: colors.danger },
});
