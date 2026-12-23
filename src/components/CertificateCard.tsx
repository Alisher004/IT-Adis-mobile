import { StyleSheet, View } from 'react-native';

import { fill } from '../certificates/fill';
import type { Certificate } from '../certificates/types';
import { useI18n } from '../i18n/I18nProvider';
import { formatDate } from '../profile/format';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { Text } from './Text';

export const certificateColors = { red: '#E5383B', blue: '#2F6BFF' } as const;

/** Сертификаттын визуалы: кызыл/көк. */
export function CertificateCard({ certificate: c }: { certificate: Certificate }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const accent = certificateColors[c.variant];
  return (
    <View style={[styles.card, { borderColor: accent, backgroundColor: colors.surface }]}>
      <View style={styles.header}>
        <View>
          <Text variant="heading" style={{ color: colors.primary }}>IT-ADIS</Text>
          <Text variant="caption" tone="muted">IT АКАДЕМИЯ</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: accent }]}>
          <Text variant="caption" style={styles.badgeText}>{t(`cert.badge.${c.variant}` as 'cert.badge.red')}</Text>
        </View>
      </View>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <Text variant="label" style={[styles.center, { color: accent }]}>{t(`cert.kicker.${c.variant}` as 'cert.kicker.red')}</Text>
      <Text variant="title" style={styles.center}>{c.student_name}</Text>
      <Text tone="muted" style={styles.center}>{fill(t(`cert.body.${c.variant}` as 'cert.body.red'), { course: c.course_title, score: c.score })}</Text>
      <View style={[styles.line, { backgroundColor: colors.border }]} />
      <View style={styles.footer}>
        <Text variant="caption" tone="muted">
          {'ID: '}
          <Text variant="caption" style={styles.id} accessibilityLabel={c.id}>{c.id}</Text>
        </Text>
        <Text variant="caption" tone="muted">{formatDate(c.issued_at)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 2, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.full },
  badgeText: { color: '#FFFFFF', fontWeight: '800' },
  line: { height: 1 },
  center: { textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  id: { fontFamily: 'monospace', fontWeight: '700' },
});
