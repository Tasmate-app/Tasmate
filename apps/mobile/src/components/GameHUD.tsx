import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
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
  spacing,
} from '../theme/tokens';

export function GameHUD({
  onOpenNavigation,
  docked = false,
}: {
  onOpenNavigation?: () => void;
  docked?: boolean;
}) {
  const router = useRouter();
  const inventory = useMobileAppStore((s) => s.inventory);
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
      style={({ pressed }) => [styles.settingsButton, pressed ? styles.pressed : null]}
    >
      <Text
        style={styles.settingsGlyph}
        maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
      >
        ⚙
      </Text>
    </Pressable>
  );

  const currencyButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`通貨 ${inventory.currency}`}
      accessibilityHint="かばんを開いて星屑やかけらを確認します"
      hitSlop={4}
      android_ripple={{ color: colors.primarySoft, borderless: true }}
      onPress={() => router.push('/inventory')}
      style={({ pressed }) => [styles.currencyChip, pressed ? styles.pressed : null]}
    >
      <View style={styles.currencyGlyphBox}>
        <Text
          style={styles.currencyGlyph}
          maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
        >
          {resourcePalette.currency.glyph}
        </Text>
      </View>
      <Text style={styles.currencyValue}>{inventory.currency}</Text>
      <Text
        style={styles.currencyChevron}
        maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
      >
        ›
      </Text>
    </Pressable>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <View style={styles.bar}>
        <View style={styles.mainRow}>
          {!docked && onOpenNavigation !== undefined && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="メニューを開く"
              hitSlop={8}
              android_ripple={{ color: colors.primarySoft, borderless: true }}
              onPress={onOpenNavigation}
              style={({ pressed }) => [
                styles.menuButton,
                pressed ? styles.pressed : null,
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
          {!docked && (
            <Image
              source={brandIcon}
              style={styles.brandMark}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              accessibilityLabel="Tasmate"
            />
          )}
          {currencyButton}
          {settingsButton}
        </View>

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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
  },
  bar: {
    backgroundColor: colors.surfaceGlassStrong,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.tight,
    gap: spacing.xs,
  },
  mainRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: control.minTouch,
  },
  brandMark: {
    width: 32,
    height: 32,
    flexShrink: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  currencyChip: {
    minHeight: control.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.goldSoft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    paddingHorizontal: spacing.snug,
  },
  currencyGlyphBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
  },
  currencyGlyph: {
    color: colors.goldInk,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.black,
  },
  currencyValue: {
    color: colors.goldInk,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.black,
    fontVariant: ['tabular-nums'],
  },
  currencyChevron: {
    color: colors.goldInk,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.bold,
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
  pressed: {
    opacity: 0.7,
  },
  settingsGlyph: {
    color: colors.primaryDark,
    fontSize: typography.heading.fontSize,
    fontWeight: fontWeight.bold,
    lineHeight: 22,
    includeFontPadding: false,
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
    fontWeight: fontWeight.bold,
  },
  sessionValue: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.black,
    fontVariant: ['tabular-nums'],
  },
  activeTask: {
    flexShrink: 1,
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
});
