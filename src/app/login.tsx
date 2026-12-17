import { Redirect } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Input, Screen, Text } from '../components';
import { useAuth } from '../auth/AuthProvider';
import { useI18n } from '../i18n/I18nProvider';

export default function LoginScreen() {
  const { t } = useI18n();
  const { session, configured, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    setBusy(true);
    setFailed(false);
    setFailed(!(await signIn(email, password)));
    setBusy(false);
  };

  return (
    <Screen title={t('auth.signIn')}>
      <Card>
        {!configured ? <Text tone="danger">{t('auth.notConfigured')}</Text> : null}
        <Input label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Input
          label={t('auth.password')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          onSubmitEditing={submit}
          error={failed ? t('auth.error') : undefined}
        />
        <Button title={t('auth.signIn')} onPress={submit} loading={busy} disabled={!configured || !email || !password} />
      </Card>
    </Screen>
  );
}
