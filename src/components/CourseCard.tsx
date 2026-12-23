import { StyleSheet, View } from 'react-native';

import { useI18n } from '../i18n/I18nProvider';
import type { MyCourse } from '../student/types';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, type StatusKey } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';
import { StatusChip } from './StatusChip';
import { Text } from './Text';

const chip: Record<MyCourse['status'], StatusKey> = { active: 'accepted', finished: 'submitted', locked: 'reviewing' };

type Props = { course: MyCourse; onContinue: () => void; onOpen: () => void; onAssignments: () => void };

export function CourseCard({ course, onContinue, onOpen, onAssignments }: Props) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const locked = course.status === 'locked';
  return (
    <Card style={styles.card}>
      <View style={[styles.cover, { backgroundColor: colors.surfaceAlt }]}>
        <Icon name={locked ? 'lock' : 'courses'} size={44} color={locked ? colors.textMuted : colors.primary} />
      </View>
      <View style={styles.row}>
        <StatusChip status={chip[course.status]} label={t(`courses.${course.status}` as 'courses.active')} />
        {!locked ? (
          <Text variant="title" style={{ color: colors.primary, fontVariant: ['tabular-nums'] }}>{`${course.percent}%`}</Text>
        ) : null}
      </View>
      <Text variant="heading">{course.title}</Text>
      {locked ? (
        <Text tone="muted">{t('courses.lockedText')}</Text>
      ) : (
        <>
          <Text tone="muted">{course.total_lessons === 0 ? t('courses.noLessons') : `${course.done_lessons} / ${course.total_lessons} ${t('courses.done')}`}</Text>
          <ProgressBar value={course.percent} label={course.title} />
          <View style={styles.buttons}>
            {course.next_lesson ? (
              <View style={styles.flex}>
                <Button title={t('courses.continue')} icon="play" onPress={onContinue} />
              </View>
            ) : (
              <View style={styles.flex}>
                <Button title={t('courses.open')} icon="list2" onPress={onOpen} />
              </View>
            )}
            <View style={styles.flex}>
              <Button title={t('courses.assignment')} icon="homework" variant="secondary" onPress={onAssignments} />
            </View>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  cover: { height: 120, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  buttons: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
