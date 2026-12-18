import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useResponsive } from '../layout/useResponsive';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Text } from './Text';

/** Бардык экрандардын кабыгы: safe area, аталыш, туурасы чектелген мазмун. */
export function Screen({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  const { isCompact } = useResponsive();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: colors.background }]}>
      <LinearGradient colors={[colors.glow, 'transparent']} style={styles.glow} pointerEvents="none" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: isCompact ? spacing.lg : spacing.xxl }}>
        <View style={styles.content}>
          {title ? (
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 360 },
  content: { width: '100%', maxWidth: 960, alignSelf: 'center', gap: spacing.lg },
});
