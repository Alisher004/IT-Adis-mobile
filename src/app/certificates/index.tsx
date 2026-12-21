import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { SegmentedControl } from '../../components/SegmentedControl';
import { useAppData } from '../../data/AppDataProvider';
import type { CertificateVariant } from '../../domain/types';
import { formatDate } from '../../lib/format';
import { colors, spacing } from '../../theme';

type Filter = 'all' | CertificateVariant;

export default function CertificatesListScreen() {
  const { ready, data, student } = useAppData();
  const [filter, setFilter] = useState<Filter>('all');

  if (!ready || !data) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  const mine = data.certificates
    .filter((c) => c.studentId === student.id)
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
  const visible = filter === 'all' ? mine : mine.filter((c) => c.variant === filter);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SegmentedControl<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Баары' },
          { value: 'red', label: 'Кызыл', activeColor: colors.red },
          { value: 'blue', label: 'Көк', activeColor: colors.blue },
        ]}
      />

      {visible.length === 0 ? (
        <Text style={styles.empty}>
          Сертификат жок. Курсту аяктаганыңызда бул жерде пайда болот.
        </Text>
      ) : (
        visible.map((c) => {
          const accent = c.variant === 'red' ? colors.red : colors.blue;
          return (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/certificates/${c.id}`)}
              style={({ pressed }) => [pressed && { opacity: 0.8 }]}
            >
              <Card borderColor={accent}>
                <View style={styles.rowTop}>
                  <Text style={styles.courseTitle}>{c.courseTitle}</Text>
                  <View style={[styles.badge, { backgroundColor: accent }]}>
                    <Text style={styles.badgeText}>{c.variant === 'red' ? 'Кызыл' : 'Көк'}</Text>
                  </View>
                </View>
                <Text style={styles.meta}>
                  {c.id} · {formatDate(c.issuedAt)}
                </Text>
              </Card>
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg, flexGrow: 1 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl, lineHeight: 22 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  courseTitle: { color: colors.text, fontWeight: '700', fontSize: 16, flex: 1 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { color: colors.text, fontWeight: '800', fontSize: 12 },
  meta: { color: colors.textMuted, fontSize: 13 },
});
