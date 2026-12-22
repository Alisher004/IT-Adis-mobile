import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Input, Loader, Modal, Screen, ScreenHeader, SegmentedControl, StarRating, StatusChip, Text } from '../components';
import { useAuth } from '../auth/AuthProvider';
import { useI18n } from '../i18n/I18nProvider';
import { feedbackByStatus, moderate } from '../feedback/api';
import type { FeedbackStatus, ModerationItem } from '../feedback/types';
import { spacing } from '../theme/tokens';

const chipOf = { pending: 'reviewing', approved: 'accepted', rejected: 'returned' } as const;

export default function ModerationScreen() {
  const { t } = useI18n();
  const { profile } = useAuth();
  const [status, setStatus] = useState<FeedbackStatus>('pending');
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<ModerationItem | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await feedbackByStatus(status));
    } catch {
      setError(t('mod.error'));
    } finally {
      setLoading(false);
    }
  }, [status, t]);

  useEffect(() => {
    if (profile?.is_admin) void load();
  }, [load, profile?.is_admin]);

  const decide = async (item: ModerationItem, next: 'approved' | 'rejected', reason: string) => {
    setError(null);
    try {
      await moderate(item.id, next, reason);
      setRejecting(null);
      setNote('');
      await load();
    } catch {
      setError(t('mod.error'));
    }
  };

  if (!profile?.is_admin) {
    return (
      <Screen>
        <ScreenHeader title={t('mod.title')} onBack={() => router.back()} />
        <EmptyState icon="shield" title={t('mod.noAccess')} />
      </Screen>
    );
  }

  const options = (['pending', 'approved', 'rejected'] as const).map((value) => ({ value, label: t(`fb.status.${value}`) }));

  return (
    <Screen>
      <ScreenHeader title={t('mod.title')} onBack={() => router.back()} />
      <SegmentedControl label={t('mod.title')} options={options} value={status} onChange={setStatus} />
      {error ? <Text tone="danger">{error}</Text> : null}
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : items.length === 0 ? (
        <EmptyState icon="chat" title={t('mod.empty')} />
      ) : (
        items.map((f) => (
          <Card key={f.id}>
            <View style={styles.row}>
              <Text variant="heading" style={styles.name}>
                {f.student?.full_name || '—'}
              </Text>
              <StatusChip status={chipOf[f.status]} label={t(`fb.status.${f.status}`)} />
            </View>
            <StarRating value={f.rating} />
            <Text>{f.body}</Text>
            {f.moderation_note ? <Text tone="muted">{`${t('fb.reason')}: ${f.moderation_note}`}</Text> : null}
            <View style={styles.row}>
              {f.status !== 'approved' ? <Button style={styles.flex} title={t('mod.approve')} onPress={() => decide(f, 'approved', '')} /> : null}
              {f.status !== 'rejected' ? <Button style={styles.flex} title={t('mod.reject')} variant="danger" onPress={() => setRejecting(f)} /> : null}
            </View>
          </Card>
        ))
      )}
      <Modal visible={Boolean(rejecting)} title={t('mod.reject')} onClose={() => setRejecting(null)}>
        <Input label={t('mod.reasonLabel')} value={note} onChangeText={setNote} multiline style={{ minHeight: 90 }} maxLength={500} />
        <Button title={t('mod.reject')} variant="danger" onPress={() => rejecting && decide(rejecting, 'rejected', note)} />
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { flex: 1 },
  flex: { flex: 1 },
});
