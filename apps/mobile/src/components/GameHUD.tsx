import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  MATERIAL_NAMES,
  formatElapsed,
  remainingRestSeconds,
  sessionTotalElapsedSeconds,
} from '@tasmate/core';
import brandIcon from '../../assets/icon.png';
import { useNow } from '../hooks/useNow';
import { useMobileAppStore } from '../stores/appStore';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import {
  colors,
  control,
  typography,
  fontWeight,
  radius,
  resourcePalette,
  shadows,
  spacing,
  withAlpha,
} from '../theme/tokens';

const MATERIAL_META = {
  shard_sun: resourcePalette.shard_sun,
  shard_moon: resourcePalette.shard_moon,
  shard_star: resourcePalette.shard_star,
} as const;

export function GameHUD({
  onOpenNavigation,
  docked = false,
}: {
  onOpenNavigation?: () => void;
  docked?: boolean;
}) {
  const router = useRouter();
  const inventory = useMobileAppStore((s) => s.inventory);
  const itemInventory = useMobileAppStore((s) => s.itemInventory);
  const activeSession = useMobileAppStore((s) => s.activeSession);
  const restSession = useMobileAppStore((s) => s.restSession);
  const tasks = useMobileAppStore((s) => s.tasks);

  const isWorking = activeSession !== null;
  const isResting = restSession?.state === 'active';
  const now = useNow(1000, (isWorking && activeSession.state === 'running') || isResting);
  const elapsed = sessionTotalElapsedSeconds(activeSession, now);
  const restRemaining = restSession !== null ? remainingRestSeconds(restSession, now) : 0;
  const activeTaskTitle = tasks.find((t) => t.id === activeSession?.taskId)?.title;

  const settingsButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="設定を開く"
      hitSlop={8}
      android_ripple={{ color: colors.primarySoft, borderless: true }}
      onPress={() => router.push('/settings')}
      style={({ pressed }) => [styles.settingsButton, pressed ? styles.settingsButtonPressed : null]}
    >
      <Text
        style={styles.settingsGlyph}
        maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
      >
        ⚙
      </Text>
    </Pressable>
  );

  const resourceChips = (
    <>
      <ResourceChip
        glyph={resourcePalette.currency.glyph}
        value={inventory.currency}
        color={resourcePalette.currency.color}
        label={resourcePalette.currency.label}
        highlight
      />
      <ResourceChip
        glyph={resourcePalette.stardust.glyph}
        value={itemInventory['stardust'] ?? 0}
        color={resourcePalette.stardust.color}
        label={resourcePalette.stardust.label}
      />
      <ResourceChip
        glyph={MATERIAL_META.shard_sun.glyph}
        value={inventory.materials.shard_sun}
        color={MATERIAL_META.shard_sun.color}
        label={MATERIAL_NAMES.shard_sun ?? '太陽のかけら'}
      />
      <ResourceChip
        glyph={MATERIAL_META.shard_moon.glyph}
        value={inventory.materials.shard_moon}
        color={MATERIAL_META.shard_moon.color}
        label={MATERIAL_NAMES.shard_moon ?? '月のかけら'}
      />
      <ResourceChip
        glyph={MATERIAL_META.shard_star.glyph}
        value={inventory.materials.shard_star}
        color={MATERIAL_META.shard_star.color}
        label={MATERIAL_NAMES.shard_star ?? '星のかけら'}
      />
    </>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.bar}>
        {docked ? (
          <View style={styles.mainRow}>
            <View style={styles.resourcesDocked}>{resourceChips}</View>
            {settingsButton}
          </View>
        ) : (
          <>
            <View style={styles.mainRow}>
              {onOpenNavigation !== undefined && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="メニューを開く"
                  hitSlop={8}
                  android_ripple={{ color: colors.primarySoft, borderless: true }}
                  onPress={onOpenNavigation}
                  style={({ pressed }) => [
                    styles.menuButton,
                    pressed ? styles.settingsButtonPressed : null,
                  ]}
                >
                  <Text
                    style={styles.menuGlyph}
                    maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                  >
                    ☰
                  </Text>
                </Pressable>
              )}
              <View style={styles.brand}>
                <Image
                  source={brandIcon}
                  style={styles.brandMark}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
                <View style={styles.brandText}>
                  <Text style={styles.brandWord}>Tasmate</Text>
                  <Text style={styles.brandSub}>STUDY QUEST</Text>
                </View>
              </View>
              {settingsButton}
            </View>

            <View style={styles.resources}>{resourceChips}</View>
          </>
        )}

        {(isWorking || isResting) && (
          <View style={styles.sessionRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isWorking
                    ? activeSession.state === 'paused'
                      ? colors.warning
                      : colors.success
                    : colors.accent,
                },
              ]}
            />
            <Text style={styles.sessionLabel}>
              {isWorking
                ? activeSession.state === 'paused'
                  ? '一時停止中'
                  : '作業中'
                : '休憩中'}
            </Text>
            <Text style={styles.sessionValue}>
              {formatElapsed(isWorking ? elapsed : restRemaining)}
            </Text>
            {activeTaskTitle !== undefined && isWorking && (
              <Text style={styles.activeTask}>{activeTaskTitle}</Text>
            )}
          </View>
        )}
        <View pointerEvents="none" style={styles.edgeShine} />
      </View>
    </SafeAreaView>
  );
}

function ResourceChip({
  glyph,
  value,
  color,
  label,
  highlight = false,
}: {
  glyph: string;
  value: number;
  color: string;
  label: string;
  highlight?: boolean;
}) {
  return (
    <View
      accessible
      accessibilityLabel={`${label} ${value}`}
      style={[
        styles.resource,
        highlight ? styles.resourceHighlight : null,
        highlight ? { borderColor: withAlpha(colors.gold, 0.55) } : null,
      ]}
    >
      <View style={[styles.resourceGlyphBox, { backgroundColor: withAlpha(color, 0.14) }]}>
        <Text
          style={[styles.resourceGlyph, { color }]}
          maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
        >
          {glyph}
        </Text>
      </View>
      <Text style={styles.resourceValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
  },
  bar: {
    backgroundColor: colors.surfaceGlassStrong,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.tight,
    gap: spacing.xs,
    ...shadows.card,
  },
  mainRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: control.minTouch,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.tight,
    flexShrink: 1,
    minWidth: 0,
  },
  brandText: {
    flexShrink: 1,
  },
  brandMark: {
    width: 32,
    height: 32,
    flexShrink: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  brandWord: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.2,
    lineHeight: 16,
  },
  brandSub: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
    letterSpacing: 1.4,
  },
  settingsButton: {
    marginLeft: 'auto',
    width: control.minTouch,
    height: control.minTouch,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  menuButton: {
    width: control.minTouch,
    height: control.minTouch,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  menuGlyph: {
    color: colors.primaryDark,
    fontSize: typography.heading.fontSize,
    fontWeight: fontWeight.bold,
    lineHeight: 22,
    includeFontPadding: false,
  },
  settingsButtonPressed: {
    opacity: 0.7,
  },
  settingsGlyph: {
    color: colors.primaryDark,
    fontSize: typography.heading.fontSize,
    fontWeight: fontWeight.bold,
    lineHeight: 22,
    includeFontPadding: false,
  },
  resources: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    width: '100%',
  },
  resourcesDocked: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  resource: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: spacing.xs,
    paddingRight: spacing.tight,
    paddingVertical: spacing.xxs,
  },
  resourceHighlight: {
    backgroundColor: colors.goldSoft,
  },
  resourceGlyphBox: {
    width: 18,
    height: 18,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceGlyph: {
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  resourceValue: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  sessionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryPale,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.snug,
    paddingVertical: spacing.xxs,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sessionLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  sessionValue: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  activeTask: {
    flexShrink: 1,
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  edgeShine: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 0,
    height: 1,
    backgroundColor: colors.highlight,
  },
});
