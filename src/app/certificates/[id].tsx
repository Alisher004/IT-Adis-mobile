import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { Card } from '../../components/Card';
import { CertificateCard } from '../../components/CertificateCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppData } from '../../data/AppDataProvider';
import { CERTIFICATE_RULES } from '../../domain/rules';
import { exportCertificatePdf } from '../../lib/certificatePdf';
import { colors, spacing } from '../../theme';

export default function CertificateDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, data } = useAppData();
  const [exporting, setExporting] = useState(false);

  if (!ready || !data) {
    return <ActivityIndicator style={styles.loader} color={colors.accent} />;
  }

  const certificate = data.certificates.find((c) => c.id === id);
  if (!certificate) {
    return <Text style={styles.empty}>Сертификат табылган жок.</Text>;
  }

  async function onPdf() {
    setExporting(true);
    try {
      await exportCertificatePdf(certificate!);
    } catch (e) {
      Alert.alert('PDF түзүү ишке ашкан жок', e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <CertificateCard certificate={certificate} />

      <PrimaryButton title="PDF түрүндө жүктөө" onPress={onPdf} loading={exporting} />

      <Card>
        <Text style={styles.sectionTitle}>Сертификаттар боюнча эреже</Text>
        <Text style={styles.rule}>
          <Text style={{ color: colors.red, fontWeight: '700' }}>Кызыл:</Text> тест{' '}
          {CERTIFICATE_RULES.redMinFinalTestScore}%+ балл жана бардык практикалык иштер.
        </Text>
        <Text style={styles.rule}>
          <Text style={{ color: colors.blue, fontWeight: '700' }}>Көк:</Text> курсту толук аяктоо (катышуу{' '}
          {CERTIFICATE_RULES.minAttendancePercent}%+, тест {CERTIFICATE_RULES.minFinalTestScore}+).
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.lg, backgroundColor: colors.bg },
  empty: { color: colors.text, padding: spacing.lg, backgroundColor: colors.bg, flex: 1 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  rule: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
});
