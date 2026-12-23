import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Card, EmptyState, Icon, Loader, Screen, ScreenHeader, Text, type IconName } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { academyInfo } from '../../parent/api';
import type { AcademyRow } from '../../parent/types';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const CONTACTS: { key: string; icon: IconName; label: 'academy.address' | 'academy.phone' | 'academy.email' | 'academy.website' | 'academy.hours'; href?: (v: string) => string }[] = [
  { key: 'address', icon: 'school', label: 'academy.address' },
  { key: 'phone', icon: 'person', label: 'academy.phone', href: (v) => `tel:${v.replace(/[^\d+]/g, '')}` },
  { key: 'email', icon: 'send', label: 'academy.email', href: (v) => `mailto:${v}` },
  { key: 'website', icon: 'globe', label: 'academy.website', href: (v) => (/^https?:\/\//.test(v) ? v : `https://${v}`) },
  { key: 'hours', icon: 'info', label: 'academy.hours' },
];

export default function AcademyScreen() {
  const { t, language } = useI18n();
  const { colors } = useTheme();
  const [rows, setRows] = useState<AcademyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setRows(await academyInfo());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // Тандалган тилде бош болсо, экинчи тилдеги текст көрсөтүлөт. Бош талаалар жашырылат (ойдон чыгарылган дарек жок).
  const value = (key: string) => {
    const row = rows.find((r) => r.key === key);
    if (!row) return '';
    const [a, b] = language === 'ru' ? [row.value_ru, row.value_ky] : [row.value_ky, row.value_ru];
    return (a || b).trim();
  };
  const about = value('about');
  const contacts = CONTACTS.map((c) => ({ ...c, text: value(c.key) })).filter((c) => c.text);

  return (
    <Screen>
      <ScreenHeader title={t('academy.title')} align="start" />
      {loading ? (
        <Loader label={t('home.loading')} />
      ) : failed ? (
        <EmptyState title={t('hw.loadError')} actionTitle={t('hw.retry')} onAction={load} />
      ) : !about && contacts.length === 0 ? (
        <EmptyState icon="school" title={t('academy.empty')} />
      ) : (
        <>
          {about ? (
            <Card>
              <Text>{about}</Text>
            </Card>
          ) : null}
          <View style={styles.list}>
            {contacts.map((c) => {
              const link = c.href?.(c.text);
              const body = (
                <Card style={styles.row}>
                  <Icon name={c.icon} color={colors.primary} />
                  <View style={styles.flex}>
                    <Text variant="caption" tone="muted">
                      {t(c.label)}
                    </Text>
                    <Text>{c.text}</Text>
                  </View>
                  {link ? <Icon name="open" size={20} color={colors.textMuted} /> : null}
                </Card>
              );
              return link ? (
                <Pressable key={c.key} accessibilityRole="link" accessibilityLabel={`${t(c.label)}: ${c.text}`} onPress={() => void Linking.openURL(link)}>
                  {body}
                </Pressable>
              ) : (
                <View key={c.key}>{body}</View>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1, gap: 2 },
});
