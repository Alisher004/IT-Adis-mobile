import { useAuth } from '../../auth/AuthProvider';
import { Button, Card, Screen, SegmentedControl, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { languageNames, languages } from '../../i18n/translate';
import { themeModes, useTheme } from '../../theme/ThemeProvider';

export default function SettingsScreen() {
  const { t, language, setLanguage } = useI18n();
  const { mode, setMode } = useTheme();
  const { profile, session, signOut } = useAuth();

  return (
    <Screen title={t('settings.title')}>
      <Card>
        <Text variant="heading">{t('settings.language')}</Text>
        <SegmentedControl
          label={t('settings.language')}
          value={language}
          onChange={setLanguage}
          options={languages.map((value) => ({ value, label: languageNames[value] }))}
        />
      </Card>
      <Card>
        <Text variant="heading">{t('settings.theme')}</Text>
        <SegmentedControl
          label={t('settings.theme')}
          value={mode}
          onChange={setMode}
          options={themeModes.map((value) => ({ value, label: t(`settings.theme.${value}`) }))}
        />
        <Text variant="caption" tone="muted">
          {t('settings.themeHint')}
        </Text>
      </Card>
      <Card>
        <Text variant="heading">{t('auth.account')}</Text>
        <Text tone="muted">{profile?.full_name || session?.user.email}</Text>
        <Button title={t('auth.signOut')} icon="logout" variant="secondary" onPress={signOut} />
      </Card>
    </Screen>
  );
}
