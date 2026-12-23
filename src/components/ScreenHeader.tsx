import { Pressable, StyleSheet, View } from 'react-native';

import { useI18n } from '../i18n/I18nProvider';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

/** Артка түймөсү, ортодо аталыш, оң жакта жарык/караңгы алмаштыргыч. */
export function ScreenHeader({ title, onBack, align = 'center' }: { title: string; onBack?: () => void; align?: 'center' | 'start' }) {
  const { colors, isDark, setMode } = useTheme();
  const { t } = useI18n();
  const circle = [styles.circle, { backgroundColor: colors.surfaceAlt }];
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t('hw.back')} onPress={onBack} style={circle}>
          <Icon name="back" />
        </Pressable>
      ) : align === 'center' ? (
        <View style={styles.circle} />
      ) : null}
      <Text variant={align === 'start' ? 'title' : 'heading'} accessibilityRole="header" numberOfLines={1} style={[styles.title, align === 'start' && styles.start]}>
        {title}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t('hw.toggleTheme')} onPress={() => setMode(isDark ? 'light' : 'dark')} style={circle}>
        <Icon name={isDark ? 'sun' : 'moon'} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  circle: { width: touchTarget + 4, height: touchTarget + 4, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, textAlign: 'center' },
  start: { textAlign: 'left' },
});
