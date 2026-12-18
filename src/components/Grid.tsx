import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useResponsive } from '../layout/useResponsive';
import { spacing } from '../theme/tokens';

/** Экрандын туурасына жараша 1, 2 же 3 тилке. */
export function Grid({ children }: { children: ReactNode }) {
  const { columns } = useResponsive();
  return (
    <View style={styles.grid}>
      {Children.map(children, (child) => (
        <View style={{ width: `${100 / columns}%`, padding: spacing.sm }}>{child}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -spacing.sm },
});
