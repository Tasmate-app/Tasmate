import { useWindowDimensions } from 'react-native';
import { isLargeText } from '../theme/largeText';

export function useLargeText(): boolean {
  const { fontScale } = useWindowDimensions();
  return isLargeText(fontScale);
}
