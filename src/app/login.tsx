import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { useAuth } from '@/auth/AuthContext';
import { createUser, listUsers } from '@/db/repository';
import { t } from '@/i18n/ky';
import type { Role, User } from '@/types';
import { Button, Card, Field } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';
import { showError } from '@/ui/alerts';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [users] = useState<User[]>(() => listUsers());
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('student');

  function onCreate() {
    try {
      signIn(createUser(name, role));
    } catch (error) {
      showError(error);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Stack.Screen options={{ title: t.login.title }} />

      <Text style={styles.heading}>{t.login.pickUser}</Text>
      {users.map((user) => (
        <Pressable key={user.id} onPress={() => signIn(user)} accessibilityRole="button">
          <Card>
            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userRole}>{user.role === 'teacher' ? t.login.teacher : t.login.student}</Text>
          </Card>
        </Pressable>
      ))}

      <Text style={styles.heading}>{t.login.newUser}</Text>
      <Card>
        <Field label={t.login.name} value={name} onChangeText={setName} />
        <Text style={styles.label}>{t.login.role}</Text>
        <View style={styles.roleRow}>
          {(['student', 'teacher'] as const).map((value) => (
            <Pressable
              key={value}
              onPress={() => setRole(value)}
              style={[styles.roleChip, role === value && styles.roleChipActive]}
              accessibilityRole="radio"
              accessibilityState={{ selected: role === value }}
            >
              <Text style={[styles.roleText, role === value && styles.roleTextActive]}>
                {value === 'teacher' ? t.login.teacher : t.login.student}
              </Text>
            </Pressable>
          ))}
        </View>
        <Button title={t.login.create} onPress={onCreate} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing, gap: 12, backgroundColor: colors.bg, flexGrow: 1 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text, marginTop: 8 },
  userName: { fontSize: 17, fontWeight: '600', color: colors.text },
  userRole: { fontSize: 14, color: colors.muted },
  label: { color: colors.muted, fontSize: 14, fontWeight: '500' },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  roleChipActive: { borderColor: colors.blue, backgroundColor: colors.blueBg },
  roleText: { color: colors.text, fontWeight: '600' },
  roleTextActive: { color: colors.blue },
});
