import { StyleSheet, View } from 'react-native';

import { Card, StatusChip, Text } from '../components';
import { useI18n } from '../i18n/I18nProvider';
import { useTheme } from '../theme/ThemeProvider';
import { statusOf } from './status';
import type { Submission } from './types';

export function FeedbackCard({ submission, maxScore }: { submission: Submission; maxScore: number }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const status = statusOf(submission);
  const scoreColor = status === 'accepted' ? colors.status.accepted.fg : colors.text;
  return (
    <Card style={{ backgroundColor: colors.surfaceAlt }}>
      <View style={styles.row}>
        <View style={styles.name}>
          <Text variant="heading">{t('hw.feedback')}</Text>
          {submission.grader?.full_name ? <Text tone="muted">{submission.grader.full_name}</Text> : null}
        </View>
        {submission.score != null ? (
          <Text variant="heading" style={{ color: scoreColor }}>{`${submission.score} / ${maxScore}`}</Text>
        ) : null}
      </View>
      <StatusChip status={status} />
      {submission.feedback ? <Text>{submission.feedback}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  name: { flex: 1 },
});
