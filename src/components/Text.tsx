import { Text as RNText, type TextProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { typography, type TextVariant } from '../theme/tokens';

type Props = TextProps & {
  variant?: TextVariant;
  tone?: 'default' | 'muted' | 'danger';
};

export function Text({ variant = 'body', tone = 'default', style, ...rest }: Props) {
  const { colors } = useTheme();
  const color = { default: colors.text, muted: colors.textMuted, danger: colors.danger }[tone];
  return <RNText style={[typography[variant], { color }, style]} {...rest} />;
}
