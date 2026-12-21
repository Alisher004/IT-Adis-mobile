import { useWindowDimensions } from 'react-native';

import { columnsFor, getSizeClass } from './breakpoints';

export function useResponsive() {
  const { width } = useWindowDimensions();
  const sizeClass = getSizeClass(width);
  return {
    sizeClass,
    columns: columnsFor[sizeClass],
    isCompact: sizeClass === 'compact',
    isExpanded: sizeClass === 'expanded',
  };
}
