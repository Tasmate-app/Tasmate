import type { CharacterAttribute } from '@tasmate/types';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { attributePalette, colors, radius, shadows, typography, withAlpha } from '../theme/tokens';

interface CharacterEmblemProps {
  attribute?: CharacterAttribute;
  size?: number;
  selected?: boolean;
  level?: number;
  style?: StyleProp<ViewStyle>;
}

export function CharacterEmblem({
  attribute = 'none',
  size = 56,
  selected = false,
  level,
  style,
}: CharacterEmblemProps) {
  const palette = attributePalette[attribute];
  const ring = Math.max(6, Math.round(size * 0.14));

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: palette.soft,
          borderColor: palette.color,
          padding: ring,
        },
        selected ? [styles.selected, shadows.card] : null,
        style,
      ]}
    >
      <View
        style={[
          styles.inner,
          {
            borderRadius: size / 2,
            borderColor: withAlpha(palette.color, 0.3),
            backgroundColor: colors.surface,
          },
        ]}
      >
        <Text
          style={[styles.glyph, { color: palette.color }]}
          maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
        >
          {palette.glyph}
        </Text>
      </View>
      <View style={[styles.spark, { backgroundColor: palette.color }]} />
      {level !== undefined && (
        <View style={[styles.level, { borderColor: palette.color }]}>
          <Text style={[styles.levelText, { color: palette.deep }]}>Lv.{level}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  selected: {
    borderWidth: 3,
  },
  inner: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  glyph: {
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
  },
  spark: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    top: 3,
    right: 6,
    opacity: 0.75,
  },
  level: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  levelText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
});
