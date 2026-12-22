import { Stack } from 'expo-router';
import { colors } from '@/ui/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.blue,
        headerStyle: { backgroundColor: colors.card },
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
    
  );
}
