import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCurrentUser } from '@/auth/AuthContext';
import { listAttemptsForUser } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { AttemptListItem } from '@/types';
import { Badge, Card, Message } from '@/ui/components';
import { showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function HistoryScreen() {
  const user = useCurrentUser();
  const router = useRouter();
  const [items, setItems] = useState<AttemptListItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      try {
        // Репозиторий отдаёт только попытки самого пользователя.
        setItems(listAttemptsForUser(user, user.id));
      } catch (error) {
        showError(error);
      }
    }, [user]),
  );

  return (
    <>
      <Stack.Screen options={{ title: t.history.title }} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Message text={t.history.empty} />}
        renderItem={({ item }) => {
          const open = item.submittedAt === null;
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(open ? `/quiz/${item.id}` : `/result/${item.id}`)}
            >
              <Card>
                <Text style={styles.title}>{item.testTitle}</Text>
                <Text style={styles.date}>
                  {new Date(item.startedAt).toLocaleString()}
                  {!open && item.submittedAt ? ` · ${t.history.submittedAt}` : ''}
                </Text>
                <View style={styles.row}>
                  {open ? (
                    <Badge text={t.history.inProgress} tone="neutral" />
                  ) : (
                    <>
                      <Badge
                        text={item.passed ? t.history.passedShort : t.history.failedShort}
                        tone={item.passed ? 'success' : 'danger'}
                      />
                      <Text style={styles.percent}>{item.percent ?? 0}%</Text>
                    </>
                  )}
                </View>
              </Card>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing, gap: 12 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  date: { fontSize: 13, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  percent: { fontSize: 18, fontWeight: '700', color: colors.text },
});
