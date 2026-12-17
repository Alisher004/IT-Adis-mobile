import { Pressable, StyleSheet, View } from 'react-native';

import { useI18n } from '../i18n/I18nProvider';
import { useTheme } from '../theme/ThemeProvider';
import { spacing, touchTarget } from '../theme/tokens';
import { Icon } from './Icon';

type Props = { value: number; onChange?: (value: number) => void };

/** onChange жок болсо — окуу үчүн гана. */
export function StarRating({ value, onChange }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={styles.row} accessibilityRole={onChange ? 'radiogroup' : 'text'} accessibilityLabel={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <Icon name={n <= value ? 'star' : 'starOutline'} size={onChange ? 32 : 18} color={n <= value ? colors.trophy : colors.textMuted} />;
        return onChange ? (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityLabel={`${n} ${t('fb.star')}`}
            accessibilityState={{ checked: n === value }}
            onPress={() => onChange(n)}
            style={styles.hit}
          >
            {icon}
          </Pressable>
        ) : (
          <View key={n}>{icon}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  hit: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
});
