import { router } from 'expo-router';

import { EmptyState, Grid, HomeworkCard, Loader, Screen, ScreenHeader, Text } from '../../components';
import { useAuth } from '../../auth/AuthProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { formatDue, mySubmission, statusOf } from '../../homework/status';
import { useAssignments } from '../../homework/useAssignments';
import type { Assignment } from '../../homework/types';

export default function HomeworkListScreen() {
  const { t } = useI18n();
  const { profile, session } = useAuth();
  const { items, loading, failed, reload } = useAssignments();
  const isTeacher = profile?.role === 'teacher';
  const userId = session?.user.id ?? '';

  const subtitleOf = (a: Assignment) => {
    if (isTeacher) return `${a.course?.title ?? ''} • ${t('hw.submissionsCount')}: ${a.submissions.length}`;
    const mine = mySubmission(a, userId);
    if (mine?.score != null) return `${t('hw.score')}: ${mine.score}/${a.max_score}`;
    return a.due_at ? `${t('hw.due')}: ${formatDue(a.due_at, new Date(), t('hw.today'))}` : (a.course?.title ?? '');
  };

  return (
    <Screen>
      <ScreenHeader title={t('hw.title')} />
      <Text variant="title" accessibilityRole="header">
        {t('hw.listTitle')}
      </Text>
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={reload} />
      ) : items.length === 0 ? (
        <EmptyState icon="homework" title={t('hw.empty')} description={t('hw.emptyText')} />
      ) : (
        <Grid>
          {items.map((a) => (
            <HomeworkCard
              key={a.id}
              title={a.title}
              subtitle={subtitleOf(a)}
              status={isTeacher ? undefined : statusOf(mySubmission(a, userId))}
              onPress={() => router.push({ pathname: '/homework/[id]', params: { id: a.id } })}
            />
          ))}
        </Grid>
      )}
    </Screen>
  );
}
