import { StyleSheet, Text, View } from 'react-native';
import type { Certificate } from '../domain/types';
import { formatDate } from '../lib/format';
import { colors, radius, spacing } from '../theme';

/** Сертификаттын визуалы (кызыл/көк). Экранда караңгы фон менен көрсөтүлөт. */
export function CertificateCard({ certificate: c }: { certificate: Certificate }) {
  const isRed = c.variant === 'red';
  const accent = isRed ? colors.red : colors.blue;

  return (
    <View style={[styles.card, { borderColor: accent }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>IT-ADIS</Text>
          <Text style={styles.logoSub}>IT АКАДЕМИЯ</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: accent }]}>
          <Text style={styles.badgeText}>{isRed ? 'АРТЫКЧЫЛЫК МЕНЕН' : 'АЯКТАДЫ'}</Text>
        </View>
      </View>

      <View style={styles.divider} />

      <Text style={[styles.kicker, { color: accent }]}>
        {isRed ? 'РАСМИЙ КЫЗЫЛ СЕРТИФИКАТ' : 'РАСМИЙ КӨК СЕРТИФИКАТ'}
      </Text>
      <Text style={styles.name}>{c.studentName}</Text>
      <Text style={styles.body}>
        {isRed
          ? `«${c.courseTitle}» курсун ${c.score}% жыйынтык менен артыкчылык менен аяктады.`
          : `«${c.courseTitle}» курсун толук аяктады.`}
      </Text>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <Text style={styles.meta}>
          ID: <Text style={styles.id}>{c.id}</Text>
        </Text>
        <Text style={styles.meta}>{formatDate(c.issuedAt)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { color: colors.accent, fontWeight: '900', fontSize: 20 },
  logoSub: { color: colors.textMuted, fontSize: 9, letterSpacing: 1.5 },
  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill },
  badgeText: { color: colors.text, fontWeight: '800', fontSize: 11 },
  divider: { height: 1, backgroundColor: colors.border },
  kicker: { textAlign: 'center', fontWeight: '700', letterSpacing: 1.2, fontSize: 13 },
  name: { color: colors.text, textAlign: 'center', fontWeight: '800', fontSize: 26 },
  body: { color: colors.textMuted, textAlign: 'center', fontSize: 15, lineHeight: 22 },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  meta: { color: colors.textMuted, fontSize: 13 },
  id: { color: colors.text, fontWeight: '700', fontFamily: 'monospace' },
});
