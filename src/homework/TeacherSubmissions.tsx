import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { Button, Card, EmptyState, Input, Modal, StatusChip, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { spacing } from '../theme/tokens';
import { gradeSubmission, signedFileUrl } from './api';
import { gradeIssue, statusOf } from './status';
import type { Assignment, Submission } from './types';

const mono = Platform.select({ ios: 'Menlo', default: 'monospace' });

export function TeacherSubmissions({ assignment, onChanged }: { assignment: Assignment; onChanged: () => void }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState<Submission | null>(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const open = (s: Submission) => {
    setEditing(s);
    setScore(s.score == null ? '' : String(s.score));
    setFeedback(s.feedback ?? '');
    setError(null);
  };

  const openFile = async (path: string) => {
    try {
      await Linking.openURL(await signedFileUrl(path));
    } catch {
      setError(t('hw.errGrade'));
    }
  };

  const save = async (status: 'reviewing' | 'accepted' | 'returned') => {
    if (!editing) return;
    const bad = gradeIssue(score, assignment.max_score) || (status === 'accepted' && score.trim() === '');
    if (bad) return setError(t('hw.errScore'));
    setBusy(true);
    try {
      await gradeSubmission(editing.id, { status, score: score.trim() === '' ? null : Number(score), feedback });
      setEditing(null);
      onChanged();
    } catch {
      setError(t('hw.errGrade'));
    } finally {
      setBusy(false);
    }
  };

  if (assignment.submissions.length === 0) return <EmptyState icon="homework" title={t('hw.noSubmissions')} />;

  return (
    <>
      <Text variant="heading">{t('hw.submissions')}</Text>
      {assignment.submissions.map((s) => (
        <Card key={s.id}>
          <View style={styles.row}>
            <Text variant="heading" style={styles.name}>
              {s.student?.full_name || '—'}
            </Text>
            <StatusChip status={statusOf(s)} />
          </View>
          {s.file_path ? <Button title={s.file_name ?? t('hw.openFile')} icon="open" variant="secondary" onPress={() => openFile(s.file_path!)} /> : null}
          {s.code_text ? (
            <Text numberOfLines={8} style={{ fontFamily: mono }}>
              {s.code_text}
            </Text>
          ) : null}
          {s.comment ? <Text tone="muted">{s.comment}</Text> : null}
          {s.score != null ? <Text variant="label">{`${t('hw.score')}: ${s.score} / ${assignment.max_score}`}</Text> : null}
          <Button title={t('hw.grade')} onPress={() => open(s)} />
        </Card>
      ))}

      <Modal visible={Boolean(editing)} title={t('hw.gradeTitle')} onClose={() => setEditing(null)}>
        <Input
          label={`${t('hw.scoreInput')} (${t('hw.maxScore')}: ${assignment.max_score})`}
          value={score}
          onChangeText={setScore}
          keyboardType="number-pad"
        />
        <Input label={t('hw.feedbackInput')} value={feedback} onChangeText={setFeedback} multiline style={{ minHeight: 100 }} />
        {error ? <Text tone="danger">{error}</Text> : null}
        <Button title={t('hw.accept')} onPress={() => save('accepted')} loading={busy} />
        <Button title={t('hw.return')} variant="danger" onPress={() => save('returned')} disabled={busy} />
        {editing?.status === 'submitted' ? <Button title={t('hw.startReview')} variant="secondary" onPress={() => save('reviewing')} disabled={busy} /> : null}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { flex: 1 },
});
