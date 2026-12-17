import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = {
  title: string;
  description?: string;
  icon?: IconName;
  actionTitle?: string;
  onAction?: () => void;
};

export function EmptyState({ title, description, icon = 'empty', actionTitle, onAction }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      <Icon name={icon} size={48} color={colors.textMuted} />
      <Text variant="heading" style={styles.center}>
        {title}
      </Text>
      {description ? (
        <Text tone="muted" style={styles.center}>
          {description}
        </Text>
      ) : null}
      {actionTitle && onAction ? <Button title={actionTitle} onPress={onAction} variant="secondary" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: spacing.md, padding: spacing.xxl },
  center: { textAlign: 'center' },
});
