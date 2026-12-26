import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { colors, radius, spacing, withAlpha, typography } from '../theme/tokens';

interface StatTileProps {
  label: string;
  value: string;
  tone?: string;
  glyph?: string;
  style?: StyleProp<ViewStyle>;
}

export function StatTile({ label, value, tone = colors.text, glyph, style }: StatTileProps) {
  return (
    <View style={[styles.tile, style]}>
      <View pointerEvents="none" style={styles.decor}>
        <View style={[styles.mark, { backgroundColor: tone }]} />
      </View>
      <View style={styles.labelRow}>
        {glyph !== undefined && (
          <View style={[styles.glyphBox, { backgroundColor: withAlpha(tone, 0.12) }]}>
            <Text
              style={[styles.glyph, { color: tone }]}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              {glyph}
            </Text>
          </View>
        )}
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text style={[styles.value, { color: tone }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexGrow: 1,
    flexBasis: 84,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  mark: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
    opacity: 0.75,
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
  },
  glyphBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  label: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  value: {
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
});
