import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useAuth, useCurrentUser } from '@/auth/AuthContext';
import { listTests } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { TestInfo } from '@/types';
import { Card, HeaderButton, Message } from '@/ui/components';
import { showError } from '@/ui/alerts';
import { colors, spacing } from '@/ui/theme';

export default function TestsScreen() {
  const user = useCurrentUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [tests, setTests] = useState<TestInfo[]>([]);

  // Список обновляется при каждом возврате на экран (после сдачи теста, например).
  useFocusEffect(
    useCallback(() => {
      try {
        setTests(listTests());
      } catch (error) {
        showError(error);
      }
    }, []),
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: t.tests.title,
          headerLeft: () => <HeaderButton title={t.common.logout} onPress={signOut} />,
          headerRight: () =>
            user.role === 'teacher' ? (
              <HeaderButton title={t.tests.newTest} onPress={() => router.push('/manage/test/new')} />
            ) : (
              <HeaderButton title={t.tests.history} onPress={() => router.push('/history')} />
            ),
        }}
      />
      <FlatList
        data={tests}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Message text={t.tests.empty} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/tests/${item.id}`)} accessibilityRole="button">
            <Card>
              <Text style={styles.title}>{item.title}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.meta}>{t.tests.questions(item.questionCount)}</Text>
                <Text style={styles.meta}>
                  {item.totalPoints} {t.common.points}
                </Text>
                <Text style={styles.meta}>{t.tests.passing(item.passingScore)}</Text>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing, gap: 12 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  meta: { fontSize: 13, color: colors.muted },
});
