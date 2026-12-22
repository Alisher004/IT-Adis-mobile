import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = {
  icon: IconName;
  label: string;
  onPress?: () => void;
  /** Оң жакта текст-аракет (мис. «Алмаштыруу»); болбосо жебе. */
  actionText?: string;
  /** Оң жакка өз элементи (мис. тил тандагыч). Бул учурда катар басылбайт. */
  children?: ReactNode;
};

export function SettingsRow({ icon, label, onPress, actionText, children }: Props) {
  const { colors } = useTheme();
  const body = (
    <>
      <Icon name={icon} size={26} color={colors.primary} />
      <Text variant="body" style={styles.label}>
        {label}
      </Text>
      {children ??
        (actionText ? (
          <Text variant="label" style={{ color: colors.primary }}>
            {actionText}
          </Text>
        ) : (
          <Icon name="chevron" size={20} color={colors.textMuted} />
        ))}
    </>
  );
  const box = [styles.row, { backgroundColor: colors.surface, borderColor: colors.border }];
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [...box, pressed && styles.pressed]}>
      {body}
    </Pressable>
  ) : (
    <View style={box}>{body}</View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: touchTarget + 20, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  label: { flex: 1 },
  pressed: { opacity: 0.8 },
});
