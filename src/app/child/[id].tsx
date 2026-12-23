import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AchievementBadge, Avatar, Button, Card, EmptyState, Loader, Modal, ProgressBar, Screen, ScreenHeader, StatusChip, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { childAchievements, childAssignments, myChildren, unlinkChild } from '../../parent/api';
import type { Achievement, Child, ChildAssignment } from '../../parent/types';
import { formatDate } from '../../profile/format';
import { formatPoints } from '../../rating/format';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const ORDER = ['first_lesson', 'course_done', 'first_accepted', 'five_accepted', 'perfect_score', 'top3', 'all_done'];

export default function ChildScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { colors } = useTheme();
  const [child, setChild] = useState<Child | null>(null);
  const [assignments, setAssignments] = useState<ChildAssignment[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      // Сервер жалаң байланышкан баланын маалыматын кайтарат; бөтөн id үчүн бош жооп келет.
      const [kids, list, ach] = await Promise.all([myChildren(), childAssignments(id), childAchievements(id)]);
      setChild(kids.find((k) => k.student_id === id) ?? null);
      setAssignments(list);
      setAchievements([...ach].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key)));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const unlink = async () => {
    setBusy(true);
    try {
      await unlinkChild(id);
      setConfirm(false);
      router.replace('/children');
    } catch {
      setFailed(true);
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/children'));

  return (
    <Screen>
      <ScreenHeader title={t('child.title')} onBack={back} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : !child ? (
        <EmptyState icon="people" title={t('child.notFound')} actionTitle={t('children.title')} onAction={back} />
      ) : (
        <>
          <Card style={styles.profile}>
            <Avatar name={child.full_name} />
            <View style={styles.flex}>
              <Text variant="heading" numberOfLines={2}>
                {child.full_name}
              </Text>
              {child.courses ? <Text tone="muted">{child.courses}</Text> : null}
            </View>
          </Card>

          <View style={styles.stats}>
            <Stat label={t('child.points')} value={formatPoints(child.points)} />
            <Stat label={t('child.progress')} value={`${child.progress}%`} />
            <Stat label={t('child.place')} value={child.rank ? `#${child.rank}` : '—'} />
          </View>
          <ProgressBar value={child.progress} label={t('child.progress')} />

          <Text variant="heading">{t('child.achievements')}</Text>
          <View style={styles.list}>
            {achievements.map((a) => (
              <AchievementBadge key={a.key} earned={a.earned} title={t(`ach.${a.key}` as 'ach.top3')} description={t(`ach.${a.key}.d` as 'ach.top3.d')} />
            ))}
          </View>

          <Text variant="heading">{t('child.assignments')}</Text>
          {assignments.length === 0 ? (
            <Text tone="muted">{t('child.noAssignments')}</Text>
          ) : (
            <View style={styles.list}>
              {assignments.map((a) => (
                <Card key={a.assignment_id} style={styles.assignment}>
                  <View style={styles.row}>
                    <Text variant="label" style={styles.flex} numberOfLines={2}>
                      {a.title}
                    </Text>
                    <StatusChip status={a.status} />
                  </View>
                  <Text variant="caption" tone="muted">
                    {a.due_at ? `${a.course_title} • ${formatDate(a.due_at)}` : a.course_title}
                  </Text>
                  {a.score != null ? (
                    <Text variant="label" style={{ color: colors.status.accepted.fg }}>{`${a.score}/${a.max_score} ${t('child.score')}`}</Text>
                  ) : null}
                  {a.feedback ? <Text tone="muted">{a.feedback}</Text> : null}
                </Card>
              ))}
            </View>
          )}

          <Button title={t('child.unlink')} variant="dangerSoft" onPress={() => setConfirm(true)} />

          <Modal visible={confirm} title={t('child.unlinkTitle')} onClose={() => setConfirm(false)}>
            <Text>{t('child.unlinkText')}</Text>
            <Button title={t('child.unlink')} variant="danger" onPress={unlink} loading={busy} />
            <Button title={t('common.cancel')} variant="secondary" onPress={() => setConfirm(false)} />
          </Modal>
        </>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.stat}>
      <Text variant="heading" style={styles.tabular}>
        {value}
      </Text>
      <Text variant="caption" tone="muted">
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  flex: { flex: 1, gap: spacing.xs },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: spacing.sm },
  tabular: { fontVariant: ['tabular-nums'] },
  list: { gap: spacing.sm },
  assignment: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
