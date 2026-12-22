import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/theme';

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'success' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}

export function Button({ title, onPress, variant = 'primary', disabled, loading, style }: ButtonProps) {
  const { c } = useTheme();
  const off = disabled || loading;
  const opacity = off ? 0.5 : 1;
  const content = loading ? (
    <ActivityIndicator color={variant === 'ghost' ? c.text : c.onPrimary} />
  ) : (
    <Text style={[styles.buttonText, { color: variant === 'ghost' ? c.text : c.onPrimary }]}>{title}</Text>
  );

  let body: React.ReactNode;
  if (variant === 'ghost') {
    body = (
      <View style={[styles.button, { backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.border, opacity }]}>
        {content}
      </View>
    );
  } else if (variant === 'danger') {
    body = <View style={[styles.button, { backgroundColor: c.danger, opacity }]}>{content}</View>;
  } else {
    const colors = variant === 'success' ? [c.successFrom, c.successTo] : [c.primaryFrom, c.primaryTo];
    body = (
      <LinearGradient
        colors={colors as [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.button, { opacity }]}>
        {content}
      </LinearGradient>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [{ opacity: pressed && !off ? 0.85 : 1 }, style]}>
      {body}
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { c } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: c.border },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
});
