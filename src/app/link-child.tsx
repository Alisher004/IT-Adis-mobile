import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Button, Card, Icon, Input, Screen, ScreenHeader, StatusChip, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { linkChild } from '../parent/api';
import type { LinkResult } from '../parent/types';
import { checkCode, normalizeCode, type LinkStatus } from '../parent/validation';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, type StatusKey } from '../theme/tokens';

type Phase = 'idle' | 'loading' | LinkStatus | 'empty' | 'format' | 'error';

const chip: Record<Exclude<Phase, 'idle' | 'empty'>, StatusKey> = {
  loading: 'assigned',
  linked: 'accepted',
  already_linked: 'submitted',
  invalid: 'returned',
  expired: 'reviewing',
  used: 'returned',
  rate_limited: 'returned',
  format: 'returned',
  error: 'returned',
};

export default function LinkChildScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<LinkResult | null>(null);

  const submit = async () => {
    const issue = checkCode(code);
    if (issue) return setPhase(issue);
    setPhase('loading');
    setResult(null);
    try {
      const res = await linkChild(normalizeCode(code));
      setResult(res);
      setPhase(res.status);
    } catch {
      setPhase('error');
    }
  };

  const done = phase === 'linked' || phase === 'already_linked';
  const showError = phase !== 'idle' && phase !== 'loading' && !done;

  return (
    <Screen>
      <ScreenHeader title={t('link.title')} onBack={() => router.back()} />

      <Card style={styles.info}>
        <View style={[styles.qr, { backgroundColor: colors.surfaceAlt }]}>
          <Icon name="qr" size={28} color={colors.primary} />
        </View>
        <View style={styles.infoText}>
          <Text variant="label">{t('link.infoTitle')}</Text>
          <Text tone="muted">{t('link.infoText')}</Text>
        </View>
      </Card>

      <Card>
        <Input
          label={t('link.codeLabel')}
          value={code}
          onChangeText={(v) => {
            setCode(v);
            if (phase !== 'loading') setPhase('idle');
          }}
          placeholder="ADIS-4829AB"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={20}
          style={styles.code}
          onSubmitEditing={submit}
          error={showError ? t(`link.msg.${phase === 'empty' ? 'empty' : phase}` as 'link.msg.empty') : undefined}
        />
        <Button title={t('link.submit')} onPress={submit} loading={phase === 'loading'} />
        {phase !== 'idle' && phase !== 'empty' ? (
          <View accessibilityLiveRegion="polite">
            <StatusChip status={chip[phase]} label={t(`link.state.${phase}` as 'link.state.linked')} />
          </View>
        ) : null}
      </Card>

      {done && result ? (
        <View style={[styles.success, { backgroundColor: colors.status.accepted.bg, borderColor: colors.status.accepted.fg }]}>
          <View style={styles.successHead}>
            <Icon name="check" size={28} color={colors.status.accepted.fg} />
            <Text variant="heading" style={[styles.successTitle, { color: colors.status.accepted.fg }]}>
              {phase === 'linked' ? t('link.success') : t('link.msg.already_linked')}
            </Text>
          </View>
          <Card style={styles.child}>
            <Avatar name={result.child_name ?? ''} size={56} />
            <View style={styles.infoText}>
              <Text variant="heading" numberOfLines={2}>
                {result.child_name}
              </Text>
              {result.course_title ? <Text tone="muted">{result.course_title}</Text> : null}
            </View>
          </Card>
          <Button title={t('link.openChild')} onPress={() => router.replace(`/child/${result.child_id}`)} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  qr: { width: 52, height: 52, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  infoText: { flex: 1, gap: spacing.xs },
  code: { fontFamily: 'monospace', fontSize: 22, letterSpacing: 2, textAlign: 'center', fontWeight: '700' },
  success: { gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  successHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  successTitle: { flex: 1 },
  child: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
