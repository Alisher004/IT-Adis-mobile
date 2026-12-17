import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, Modal as RNModal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../i18n/I18nProvider';
import { useResponsive } from '../layout/useResponsive';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing, touchTarget } from '../theme/tokens';
import { Icon } from './Icon';
import { Text } from './Text';

type Props = { visible: boolean; title: string; onClose: () => void; children: ReactNode };

/** Телефондо астынан чыгат, кең экранда ортодо турат. */
export function Modal({ visible, title, onClose, children }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { isCompact } = useResponsive();
  const insets = useSafeAreaInsets();

  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.root, isCompact ? styles.bottom : styles.center, { backgroundColor: colors.overlay }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
            isCompact ? [styles.sheetCompact, { paddingBottom: insets.bottom }] : styles.sheetWide,
          ]}
        >
          <View style={styles.header}>
            <Text variant="heading" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} style={styles.close}>
              <Icon name="close" />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bottom: { justifyContent: 'flex-end' },
  center: { justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  sheet: { maxHeight: '90%', borderWidth: 1 },
  sheetCompact: { width: '100%', borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  sheetWide: { width: '100%', maxWidth: 480, borderRadius: radius.lg },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, paddingRight: spacing.sm, paddingTop: spacing.sm },
  title: { flex: 1 },
  close: { width: touchTarget, height: touchTarget, alignItems: 'center', justifyContent: 'center' },
  body: { padding: spacing.lg, gap: spacing.lg },
});
