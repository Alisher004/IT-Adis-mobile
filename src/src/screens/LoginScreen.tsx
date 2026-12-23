import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../auth/AuthContext';
import { colors, radius, roleLabels, spacing } from '../theme';
import type { UserRole } from '../types';

const ROLES: UserRole[] = ['student', 'teacher', 'admin'];

export function LoginScreen() {
  const { signIn } = useAuth();
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const canSubmit = name.trim().length > 0;

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>IT-Adis</Text>
      <Text style={styles.hint}>
        Демо кирүү. Чыныгы колдонууда логин жана роль сервер тарабынан текшерилиши керек.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Аты-жөнүңүз"
        placeholderTextColor={colors.muted}
        value={name}
        onChangeText={setName}
        autoCorrect={false}
      />

      <View style={styles.roles}>
        {ROLES.map((r) => (
          <Pressable key={r} onPress={() => setRole(r)} style={[styles.role, role === r && styles.roleActive]}>
            <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{roleLabels[r]}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        disabled={!canSubmit}
        onPress={() => signIn(name, role)}
        style={[styles.button, !canSubmit && styles.buttonDisabled]}
      >
        <Text style={styles.buttonText}>Кирүү</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.lg, backgroundColor: colors.bg },
  brand: { fontSize: 32, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  hint: { color: colors.muted, textAlign: 'center' },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    padding: spacing.md,
    fontSize: 16,
    backgroundColor: colors.card,
    color: colors.text,
  },
  roles: { flexDirection: 'row', gap: spacing.sm },
  role: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  roleActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  roleText: { color: colors.muted, fontWeight: '600' },
  roleTextActive: { color: colors.primary },
  button: { backgroundColor: colors.primary, borderRadius: radius, paddingVertical: 14, alignItems: 'center' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
