import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = { icon: IconName; label: string; active?: boolean; disabled?: boolean; onPress: () => void };

/** Үзүк-үзүк жээктүү жүктөө плиткасы; тандалганда түс менен бөлүнөт. */
export function UploadTile({ icon, label, active = false, disabled = false, onPress }: Props) {
  const { colors } = useTheme();
  const tint = active ? colors.primary : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.tile, { borderColor: active ? colors.primary : colors.borderStrong, backgroundColor: colors.surfaceAlt }, disabled && styles.disabled]}
    >
      <Icon name={icon} size={30} color={tint} />
      <Text variant="label" style={[styles.label, { color: active ? colors.primary : colors.text }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: touchTarget * 2,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
  },
  label: { textAlign: 'center' },
  disabled: { opacity: 0.5 },
});
