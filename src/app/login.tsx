import { Redirect } from 'expo-router';
import { useState } from 'react';

import { Button, Card, Input, Screen, Text } from '../components';
import { useAuth } from '../auth/AuthProvider';
import { useI18n } from '../i18n/I18nProvider';
import { checkName, checkNewPassword, normalizeName } from '../profile/validation';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { t } = useI18n();
  const { session, configured, signIn, signUpParent } = useAuth();
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; server?: string }>({});
  const [confirm, setConfirm] = useState(false);

  if (session) return <Redirect href="/" />;

  const submit = async () => {
    setBusy(true);
    setFailed(false);
    setFailed(!(await signIn(email, password)));
    setBusy(false);
  };

  const submitRegister = async () => {
    const next: typeof errors = {};
    if (checkName(name)) next.name = t('reg.errName');
    if (!EMAIL.test(email.trim())) next.email = t('reg.errEmail');
    if (checkNewPassword(password, password)) next.password = t('reg.errPassword');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const result = await signUpParent(normalizeName(name), email, password);
    setBusy(false);
    if (result === 'confirm') setConfirm(true);
    else if (result === 'error') setErrors({ server: t('reg.errServer') });
  };

  const toggle = () => {
    setRegister(!register);
    setErrors({});
    setConfirm(false);
    setFailed(false);
  };

  return (
    <Screen title={register ? t('reg.title') : t('auth.signIn')}>
      <Card>
        {!configured ? <Text tone="danger">{t('auth.notConfigured')}</Text> : null}
        {register && confirm ? (
          <Text accessibilityLiveRegion="polite">{t('reg.confirm')}</Text>
        ) : (
          <>
            {register ? <Input label={t('reg.name')} value={name} onChangeText={setName} autoComplete="name" maxLength={80} error={errors.name} /> : null}
            <Input
              label={t('auth.email')}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              error={errors.email}
            />
            <Input
              label={t('auth.password')}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={register ? 'new-password' : 'password'}
              onSubmitEditing={register ? submitRegister : submit}
              error={register ? (errors.password ?? errors.server) : failed ? t('auth.error') : undefined}
            />
            {register ? (
              <Button title={t('reg.submit')} onPress={submitRegister} loading={busy} disabled={!configured || !name || !email || !password} />
            ) : (
              <Button title={t('auth.signIn')} onPress={submit} loading={busy} disabled={!configured || !email || !password} />
            )}
          </>
        )}
      </Card>
      <Button title={register ? t('reg.toLogin') : t('reg.toggle')} variant="ghost" onPress={toggle} />
    </Screen>
  );
}
