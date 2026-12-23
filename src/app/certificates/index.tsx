import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { certificateRules, certificateProgress, issueCertificate, myCertificates, type Rules } from '../../certificates/api';
import { fill } from '../../certificates/fill';
import type { Certificate, CertificateProgress, CertificateVariant } from '../../certificates/types';
import { Button, Card, EmptyState, Loader, Screen, ScreenHeader, SegmentedControl, StatusChip, Text, certificateColors } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDate } from '../../profile/format';
import { spacing } from '../../theme/tokens';

type Filter = 'all' | CertificateVariant;

export default function CertificatesScreen() {
  const { t } = useI18n();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [progress, setProgress] = useState<CertificateProgress[]>([]);
  const [rules, setRules] = useState<Rules | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [c, p, r] = await Promise.all([myCertificates(), certificateProgress(), certificateRules()]);
      setCerts(c);
      setProgress(p);
      setRules(r);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const get = async (courseId: string) => {
    setBusy(courseId);
    setMessage(null);
    try {
      const res = await issueCertificate(courseId);
      setMessage(res.status === 'issued' ? t('cert.issued') : res.status === 'exists' ? t('cert.exists') : null);
      await load();
      if (res.certificate_id && res.status === 'issued') router.push(`/certificates/${res.certificate_id}`);
    } catch {
      setMessage(t('cert.error'));
    } finally {
      setBusy(null);
    }
  };

  const visible = filter === 'all' ? certs : certs.filter((c) => c.variant === filter);
  const pending = progress.filter((p) => !p.certificate_id);

  return (
    <Screen>
      <ScreenHeader title={t('cert.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : (
        <>
          <SegmentedControl<Filter>
            label={t('cert.title')}
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: t('cert.all') },
              { value: 'red', label: t('cert.red') },
              { value: 'blue', label: t('cert.blue') },
            ]}
          />
          {visible.length === 0 ? (
            <EmptyState icon="ribbon" title={t('cert.empty')} description={t('cert.emptyText')} />
          ) : (
            <View style={styles.list}>
              {visible.map((c) => (
                <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.course_title} ${c.id}`} onPress={() => router.push(`/certificates/${c.id}`)}>
                  <Card style={[styles.card, { borderColor: certificateColors[c.variant], borderWidth: 2 }]}>
                    <View style={styles.row}>
                      <Text variant="label" style={styles.flex}>{c.course_title}</Text>
                      <StatusChip status={c.variant === 'red' ? 'returned' : 'submitted'} label={t(`cert.${c.variant}` as 'cert.red')} />
                    </View>
                    <Text variant="caption" tone="muted">{`${c.id} • ${formatDate(c.issued_at)}`}</Text>
                  </Card>
                </Pressable>
              ))}
            </View>
          )}

          {pending.length > 0 ? (
            <>
              <Text variant="heading">{t('cert.available')}</Text>
              <View style={styles.list}>
                {pending.map((p) => (
                  <Card key={p.course_id} style={styles.card}>
                    <Text variant="label">{p.course_title}</Text>
                    {p.has_result ? (
                      <Text variant="caption" tone="muted">
                        {`${t('cert.attendance')}: ${p.attendance}% • ${t('cert.score')}: ${p.final_score} • ${t('cert.homework')}: ${p.hw_accepted}/${p.hw_required}`}
                      </Text>
                    ) : null}
                    {p.eligible_variant ? (
                      <>
                        <Text tone="muted">{t('cert.eligible')}</Text>
                        <Button title={t('cert.get')} icon="ribbon" onPress={() => get(p.course_id)} loading={busy === p.course_id} />
                      </>
                    ) : (
                      p.reasons.map((r) => (
                        <Text key={r} variant="caption" tone="danger">{`• ${t(`cert.reason.${r}` as 'cert.reason.score')}`}</Text>
                      ))
                    )}
                  </Card>
                ))}
              </View>
            </>
          ) : null}
          {message ? <Text accessibilityLiveRegion="polite">{message}</Text> : null}

          {rules ? (
            <Card style={styles.card}>
              <Text variant="label">{t('cert.rulesTitle')}</Text>
              <Text tone="muted">{fill(t('cert.rulesRed'), { red: rules.red_min_score })}</Text>
              <Text tone="muted">{fill(t('cert.rulesBlue'), { att: rules.min_attendance, score: rules.min_score, hw: rules.min_homework_percent })}</Text>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
});
