import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget, typography } from '../theme/tokens';
import { Text } from './Text';

type Props = TextInputProps & { label: string; error?: string };

export function Input({ label, error, style, onFocus, onBlur, ...rest }: Props) {
  const { colors, isDark } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.primary : colors.borderStrong;

  return (
    <View style={styles.wrapper}>
      <Text variant="label">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        keyboardAppearance={isDark ? 'dark' : 'light'}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
<<<<<<< HEAD
        style={[styles.input, rest.multiline && styles.multiline, { color: colors.text, backgroundColor: colors.surface, borderColor }, style]}
=======
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor }, style]}
>>>>>>> ebfc35b (kfh)
        {...rest}
      />
      {error ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  input: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: typography.body.fontSize,
  },
<<<<<<< HEAD
  multiline: { paddingVertical: spacing.md, textAlignVertical: 'top' },
=======
>>>>>>> ebfc35b (kfh)
});
