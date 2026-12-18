import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { Card, EmptyState, Loader, Screen, ScreenHeader, StatusChip, Text } from '../../components';
import { useAuth } from '../../auth/AuthProvider';
import { useI18n } from '../../i18n/I18nProvider';
import { getAssignment } from '../../homework/api';
import { FeedbackCard } from '../../homework/FeedbackCard';
import { canSubmit, formatDue, mySubmission, statusOf } from '../../homework/status';
import { SubmitForm } from '../../homework/SubmitForm';
import { TeacherSubmissions } from '../../homework/TeacherSubmissions';
import type { Assignment } from '../../homework/types';

export default function HomeworkDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { profile, session } = useAuth();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setAssignment(await getAssignment(id));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const userId = session?.user.id ?? '';
  const mine = assignment ? mySubmission(assignment, userId) : undefined;
  const status = statusOf(mine);

  return (
    <Screen>
      <ScreenHeader title={assignment?.title ?? t('hw.title')} onBack={() => router.back()} />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed || !assignment ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={() => { setLoading(true); void load(); }} />
      ) : (
        <>
          <Card>
            <Text variant="title">{assignment.title}</Text>
            {assignment.description ? <Text>{assignment.description}</Text> : null}
            {assignment.due_at ? (
              <Text tone="muted">{`${t('hw.due')}: ${formatDue(assignment.due_at, new Date(), t('hw.today'))}`}</Text>
            ) : null}
            {profile?.role !== 'teacher' ? <StatusChip status={status} /> : null}
          </Card>

          {profile?.role === 'teacher' ? (
            <TeacherSubmissions assignment={assignment} onChanged={load} />
          ) : (
            <>
              {mine && (mine.score != null || mine.feedback) ? <FeedbackCard submission={mine} maxScore={assignment.max_score} /> : null}
              {canSubmit(status) ? (
                <SubmitForm key={mine?.id ?? 'new'} assignment={assignment} studentId={userId} previous={mine} onDone={load} />
              ) : (
                <Text tone="muted">{t('hw.locked')}</Text>
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
