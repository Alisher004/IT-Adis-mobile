import { Image, StyleSheet, View } from 'react-native';

import { spacing } from '../theme/tokens';
import { Text } from './Text';

/** Ортодо турган, фону жок эмблема жана аталыш. */
export function BrandHeader() {
  return (
    <View style={styles.box}>
      <Image source={require('../assets/itadis-emblem.png')} style={styles.emblem} resizeMode="contain" accessibilityLabel="ITadis" />
      <Text variant="heading">ITadis</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: spacing.xs },
  emblem: { width: 120, height: 120 },
});
