import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLargeText } from '../hooks/useLargeText';
import { colors, fontWeight, spacing, typography } from '../theme/tokens';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({ title, subtitle, right, style }: ScreenHeaderProps) {
  const largeText = useLargeText();
  return (
    <View style={[styles.wrap, largeText ? styles.wrapStacked : null, style]}>
      <View style={[styles.text, largeText ? styles.textStacked : null]}>
        <Text style={styles.title}>{title}</Text>
        {subtitle !== undefined && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {right !== undefined && (
        <View style={largeText ? styles.rightStacked : undefined}>{right}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  wrapStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  textStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  rightStacked: {
    alignSelf: 'flex-start',
  },
  title: {
    color: colors.text,
    fontSize: typography.title.fontSize,
    fontWeight: fontWeight.black,
    letterSpacing: 0.2,
    lineHeight: 32,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
    marginTop: 1,
  },
});
