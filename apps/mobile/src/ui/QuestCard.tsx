import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { TimerMode } from '@tasmate/types';
import { Badge, type BadgeTone } from './Badge';
import { GameButton } from './GameButton';
import { useLargeText } from '../hooks/useLargeText';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { colors, typography, radius, shadows, spacing, withAlpha } from '../theme/tokens';

interface QuestCardBadge {
  label: string;
  tone?: BadgeTone;
}

interface QuestCardProps {
  title: string;
  category: string;
  categoryColor: string;
  schedule: string;
  time: string;
  estimatedMinutes: number;
  timerMode?: TimerMode;
  description?: string;
  badges?: QuestCardBadge[];
  onPress: () => void;
  onStart: () => void;
}

export function QuestCard({
  title,
  category,
  categoryColor,
  schedule,
  time,
  estimatedMinutes,
  timerMode,
  description,
  badges = [],
  onPress,
  onStart,
}: QuestCardProps) {
  const stopwatch = timerMode === 'stopwatch';
  const largeText = useLargeText();
  const durationLabel = stopwatch ? '予定時間なし' : `${estimatedMinutes}分`;
  const cardLabel = [
    title,
    `予定 ${schedule}`,
    time,
    durationLabel,
    `カテゴリ ${category}`,
    ...badges.map((badge) => badge.label),
    ...(description !== undefined && description !== '' ? [`説明 ${description}`] : []),
    '編集',
  ].join('、');
  const startLabel = `${title}の${stopwatch ? '計測を開始' : '出撃準備'}`;
  return (
    <View style={[styles.card, { borderColor: withAlpha(categoryColor, 0.24) }]}>
      <View pointerEvents="none" style={styles.decor}>
        <View style={[styles.rail, { backgroundColor: categoryColor }]} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={cardLabel}
        onPress={onPress}
        style={({ pressed }) => [styles.main, pressed ? styles.pressed : null]}
      >
        <View style={[styles.gem, { backgroundColor: withAlpha(categoryColor, 0.12) }]}>
          <View style={[styles.gemRing, { borderColor: withAlpha(categoryColor, 0.34) }]}>
            <Text
              style={[styles.gemGlyph, { color: categoryColor }]}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              ◈
            </Text>
          </View>
        </View>
        <View style={styles.body}>
          <View style={[styles.titleRow, largeText ? styles.titleRowStacked : null]}>
            <Text style={styles.title}>{title}</Text>
            {badges.map((badge) => (
              <Badge key={badge.label} label={badge.label} tone={badge.tone} />
            ))}
          </View>
          <Text style={styles.schedule}>{schedule}</Text>
          <View style={styles.chipRow}>
            <View style={styles.metaChip}>
              <Text
                style={styles.metaGlyph}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                ◷
              </Text>
              <Text style={styles.metaText}>{time}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text
                style={styles.metaGlyph}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                {stopwatch ? '⏱' : '✦'}
              </Text>
              <Text style={styles.metaText}>
                {stopwatch ? '予定時間なし' : `${estimatedMinutes}分`}
              </Text>
            </View>
            <View style={styles.metaChip}>
              <Text
                style={[styles.metaGlyph, { color: categoryColor }]}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                ◎
              </Text>
              <Text style={styles.metaText}>{category}</Text>
            </View>
          </View>
          {description !== undefined && description !== '' && (
            <Text style={styles.description}>{description}</Text>
          )}
        </View>
      </Pressable>
      <View style={styles.actions}>
        <GameButton
          label={stopwatch ? '計測開始 →' : '出撃準備 →'}
          accessibilityLabel={startLabel}
          size="sm"
          onPress={onStart}
          style={styles.start}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  rail: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
  },
  main: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  pressed: {
    opacity: 0.82,
  },
  gem: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gemRing: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  gemGlyph: {
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
  },
  body: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  titleRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  title: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
    flexShrink: 1,
    lineHeight: 19,
  },
  schedule: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 1,
  },
  metaChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  metaGlyph: {
    flexShrink: 0,
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  metaText: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  description: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 16,
    marginTop: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  start: {
    flex: 1,
  },
});
