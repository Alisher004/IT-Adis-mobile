import { StyleSheet, View } from 'react-native';

import { initials } from '../rating/format';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/tokens';
import { Text } from './Text';

export function Avatar({ name, size = 88 }: { name: string; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel={name}
      style={[styles.ring, { width: size, height: size, borderColor: colors.primary, backgroundColor: colors.surfaceAlt }]}
    >
      <Text variant="title" style={{ color: colors.primary, fontSize: size / 2.6 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({ ring: { borderWidth: 3, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' } });
