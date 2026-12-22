import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Input, Loader, Screen, ScreenHeader, SegmentedControl, StarRating, StatusChip, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { myFeedback, publishedFeedback, sendFeedback } from '../feedback/api';
import type { FeedbackStatus, MyFeedback, PublicFeedback } from '../feedback/types';
import { checkFeedback } from '../feedback/validation';
import { spacing } from '../theme/tokens';
'
'
const chipOf = { pending: 'reviewing', approved: 'accepted', rejected: 'returned' } as const;

export default function FeedbackScreen() {
  const { t } = useI18n();
  const [tab, setTab] = useState<'write' | 'all'>('write');
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<MyFeedback[]>([]);
  const [published, setPublished] = useState<PublicFeedback[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [m, p] = await Promise.all([myFeedback(), publishedFeedback()]);
      setMine(m);
      setPublished(p);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load().catch(() => setLoading(false));
  }, [load]);

  const send = async () => {
    const issue = checkFeedback({ rating, body });
    if (issue) return setError(t(issue === 'rating' ? 'fb.errRating' : issue === 'tooShort' ? 'fb.errShort' : 'fb.errLong'));
    setBusy(true);
    setError(null);
    try {
      await sendFeedback(rating, body);
      setRating(0);
      setBody('');
      setNotice(t('fb.sent'));
      await load();
    } catch {
      setError(t('fb.errSend'));
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { value: 'write' as const, label: t('fb.tabWrite') },
    { value: 'all' as const, label: t('fb.tabAll') },
  ];

  return (
    <Screen>
      <ScreenHeader title={t('fb.title')} onBack={() => router.back()} />
      <SegmentedControl label={t('fb.title')} options={tabs} value={tab} onChange={setTab} />

      {tab === 'write' ? (
        <>
          <Card>
            <Text variant="heading">{t('fb.formTitle')}</Text>
            <Text variant="label">{t('fb.rating')}</Text>
            <StarRating value={rating} onChange={setRating} />
            <Input label={t('fb.body')} placeholder={t('fb.bodyPlaceholder')} value={body} onChangeText={setBody} multiline style={{ minHeight: 120 }} />
            {error ? <Text tone="danger" accessibilityLiveRegion="polite">{error}</Text> : null}
            {notice ? <Text accessibilityLiveRegion="polite">{notice}</Text> : null}
            <Button title={t('fb.send')} icon="send" onPress={send} loading={busy} />
          </Card>
          {mine.length > 0 ? <Text variant="heading">{t('fb.mine')}</Text> : null}
          {mine.map((f) => (
            <Card key={f.id}>
              <View style={styles.row}>
                <StarRating value={f.rating} />
                <StatusChip status={chipOf[f.status]} label={t(`fb.status.${f.status as FeedbackStatus}`)} />
              </View>
              <Text>{f.body}</Text>
              {f.status === 'rejected' && f.moderation_note ? <Text tone="muted">{`${t('fb.reason')}: ${f.moderation_note}`}</Text> : null}
            </Card>
          ))}
        </>
      ) : loading ? (
        <Loader label={t('home.loading')} />
      ) : published.length === 0 ? (
        <EmptyState icon="chat" title={t('fb.noPublished')} />
      ) : (
        <>
          <Text variant="heading">{t('fb.published')}</Text>
          {published.map((f) => (
            <Card key={f.id}>
              <View style={styles.row}>
                <Text variant="label">{f.author}</Text>
                <StarRating value={f.rating} />
              </View>
              <Text>{f.body}</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
});
