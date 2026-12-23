import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '../../auth/AuthProvider';
import { Avatar, Button, Card, Icon, Input, Modal, Screen, ScreenHeader, SegmentedControl, SettingsRow, Text } from '../../components';
import { useI18n } from '../../i18n/I18nProvider';
import { languageNames, languages } from '../../i18n/translate';
import { checkName, checkNewPassword, normalizeName } from '../../profile/validation';
import { formatDate } from '../../profile/format';
import { createParentCode } from '../../parent/api';
import type { ParentCode } from '../../parent/types';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export default function ProfileScreen() {
  const { t, language, setLanguage } = useI18n();
  const { isDark, setMode } = useTheme();
  const { profile, session, signOut, changePassword, changeName } = useAuth();
  const { colors } = useTheme();
  const [nameOpen, setNameOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameBusy, setNameBusy] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [parentCode, setParentCode] = useState<ParentCode | null>(null);
  const [codeBusy, setCodeBusy] = useState(false);
  const [codeError, setCodeError] = useState(false);

  const name = profile?.full_name || session?.user.email || '';

  const openName = () => {
    setNameDraft(profile?.full_name ?? '');
    setNameError(null);
    setNameOpen(true);
  };

  const saveName = async () => {
    if (checkName(nameDraft)) return setNameError(t('name.errLen'));
    setNameBusy(true);
    setNameError(null);
    const ok = await changeName(normalizeName(nameDraft));
    setNameBusy(false);
    if (ok) setNameOpen(false);
    else setNameError(t('name.errServer'));
  };

  const newCode = async () => {
    setCodeBusy(true);
    setCodeError(false);
    try {
      setParentCode(await createParentCode());
    } catch {
      setCodeError(true);
    } finally {
      setCodeBusy(false);
    }
  };

  const openCode = () => {
    setCodeOpen(true);
    void newCode();
  };

  const closePwd = () => {
    setPwdOpen(false);
    setPassword('');
    setRepeat('');
    setError(null);
    setDone(false);
  };

  const savePassword = async () => {
    const issue = checkNewPassword(password, repeat);
    if (issue) return setError(t(issue === 'short' ? 'pwd.errShort' : 'pwd.errMismatch'));
    setBusy(true);
    setError(null);
    const ok = await changePassword(password);
    setBusy(false);
    if (ok) setDone(true);
    else setError(t('pwd.errServer'));
  };

  return (
    <Screen>
      <ScreenHeader title={t('tabs.settings')} align="start" />

      <Card style={styles.profile}>
        <Avatar name={name} />
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text variant="heading" numberOfLines={2} style={styles.nameText}>
              {name}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('profile.editName')} onPress={openName} style={styles.edit}>
              <Icon name="pencil" size={20} color={colors.primary} />
            </Pressable>
          </View>
          <Text tone="muted">{session?.user.email}</Text>
          <Text variant="label" tone="muted">{`${t('profile.registered')}: ${formatDate(session?.user.created_at)}`}</Text>
        </View>
      </Card>

      <Text variant="heading" style={styles.section}>
        {t('settings.title')}
      </Text>

      <SettingsRow icon="globe" label={t('profile.language')}>
        <View style={styles.language}>
          <SegmentedControl
            label={t('profile.language')}
            value={language}
            onChange={setLanguage}
            options={languages.map((value) => ({ value, label: languageNames[value] }))}
          />
        </View>
      </SettingsRow>
      <SettingsRow icon="contrast" label={t('profile.themeRow')} actionText={t('profile.toggle')} onPress={() => setMode(isDark ? 'light' : 'dark')} />
      {profile?.role === 'student' ? <SettingsRow icon="people" label={t('code.row')} onPress={openCode} /> : null}
      {profile?.role === 'student' ? <SettingsRow icon="ribbon" label={t('cert.title')} onPress={() => router.push('/certificates')} /> : null}
      {profile?.role !== 'parent' ? <SettingsRow icon="chat" label={t('profile.feedbackRow')} onPress={() => router.push('/feedback')} /> : null}
      {profile?.is_admin ? <SettingsRow icon="shield" label={t('settings.moderationLink')} onPress={() => router.push('/moderation')} /> : null}
      <SettingsRow icon="key" label={t('profile.password')} onPress={() => setPwdOpen(true)} />

      <Button title={t('profile.logout')} icon="logout" variant="dangerSoft" onPress={signOut} />

      <Modal visible={codeOpen} title={t('code.title')} onClose={() => setCodeOpen(false)}>
        <Text tone="muted">{t('code.text')}</Text>
        {parentCode ? (
          <>
            <Text selectable variant="title" style={styles.code} accessibilityLabel={parentCode.parent_code}>
              {parentCode.parent_code}
            </Text>
            <Text variant="caption" tone="muted" style={styles.codeCenter}>{`${t('code.validUntil')}: ${formatDate(parentCode.valid_until)}`}</Text>
          </>
        ) : null}
        {codeError ? <Text tone="danger">{t('code.error')}</Text> : null}
        <Button title={t('code.new')} variant="secondary" onPress={newCode} loading={codeBusy} />
      </Modal>

      <Modal visible={nameOpen} title={t('profile.editName')} onClose={() => setNameOpen(false)}>
        <Input label={t('name.label')} value={nameDraft} onChangeText={setNameDraft} autoFocus maxLength={80} onSubmitEditing={saveName} error={nameError ?? undefined} />
        <Button title={t('common.save')} onPress={saveName} loading={nameBusy} />
      </Modal>

      <Modal visible={pwdOpen} title={t('profile.password')} onClose={closePwd}>
        {done ? (
          <>
            <Text accessibilityLiveRegion="polite">{t('pwd.done')}</Text>
            <Button title={t('common.close')} onPress={closePwd} />
          </>
        ) : (
          <>
            <Input label={t('pwd.new')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
            <Input label={t('pwd.repeat')} value={repeat} onChangeText={setRepeat} secureTextEntry autoComplete="new-password" error={error ?? undefined} />
            <Button title={t('common.save')} onPress={savePassword} loading={busy} />
          </>
        )}
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  info: { flex: 1, gap: spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  nameText: { flexShrink: 1 },
  edit: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  section: { marginTop: spacing.sm },
  language: { width: 190 },
  code: { fontFamily: 'monospace', letterSpacing: 3, textAlign: 'center' },
  codeCenter: { textAlign: 'center' },
});
