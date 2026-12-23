import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'dangerSoft' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, variant = 'primary', icon, loading = false, disabled, style, ...rest }: Props) {
  const { colors } = useTheme();
  const inactive = Boolean(disabled) || loading;
  const palette = {
    primary: { background: colors.gradient[0], foreground: colors.onGradient, border: 'transparent' },
    secondary: { background: colors.surface, foreground: colors.text, border: colors.borderStrong },
    danger: { background: colors.danger, foreground: colors.onDanger, border: colors.danger },
    dangerSoft: { background: colors.status.returned.bg, foreground: colors.status.returned.fg, border: 'transparent' },
    ghost: { background: 'transparent', foreground: colors.primary, border: 'transparent' },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && styles.pressed,
        inactive && styles.inactive,
        style,
      ]}
      {...rest}
    >
      {variant === 'primary' && (
        <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[StyleSheet.absoluteFill, styles.fill]} />
      )}
      {loading ? (
        <ActivityIndicator color={palette.foreground} />
      ) : (
        icon && <Icon name={icon} size={20} color={palette.foreground} />
      )}
      <Text variant="label" style={[styles.title, { color: palette.foreground }]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  title: { textAlign: 'center', flexShrink: 1 },
  fill: { borderRadius: radius.full },
  pressed: { opacity: 0.8 },
  inactive: { opacity: 0.5 },
});
