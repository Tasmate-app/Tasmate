import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLargeText } from '../hooks/useLargeText';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { colors, typography, radius, spacing } from '../theme/tokens';

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({ eyebrow, title, subtitle, right, style }: ScreenHeaderProps) {
  const largeText = useLargeText();
  return (
    <View style={[styles.wrap, largeText ? styles.wrapStacked : null, style]}>
      <View style={[styles.text, largeText ? styles.textStacked : null]}>
        <View style={styles.eyebrowRow}>
          <View style={styles.badge}>
            <Text
              style={styles.badgeText}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              ✦
            </Text>
          </View>
          <Text style={styles.eyebrow}>{eyebrow}</Text>
        </View>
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
  eyebrowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  badge: {
    width: 18,
    height: 18,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  badgeText: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  eyebrow: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.6,
  },
  title: {
    color: colors.text,
    fontSize: typography.title.fontSize,
    fontWeight: '900',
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
