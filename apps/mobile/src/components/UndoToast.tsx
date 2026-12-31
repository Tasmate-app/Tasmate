import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PendingDeletion } from '@tasmate/core';
import { useMobileAppStore } from '../stores/appStore';
import { useLargeText } from '../hooks/useLargeText';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { colors, typography, radius, shadows, spacing } from '../theme/tokens';

const UNDO_VISIBLE_MS = 6000;

const KIND_LABELS: Record<PendingDeletion['kind'], string> = {
  task: 'クエスト',
  category: 'カテゴリー',
  subCategory: 'サブカテゴリー',
  recurrenceRule: '繰り返し',
  session: '作業セッション',
};

/** 削除直後に「元に戻す」操作を提示する */
export function UndoToast() {
  const insets = useSafeAreaInsets();
  const largeText = useLargeText();
  const lastDeletion = useMobileAppStore((s) => s.lastDeletion);
  const undoLastDeletion = useMobileAppStore((s) => s.undoLastDeletion);
  const dismissLastDeletion = useMobileAppStore((s) => s.dismissLastDeletion);
  const hasSupportEvent = useMobileAppStore((s) =>
    s.supportEvents.some((event) => !event.seen),
  );
  const [pressing, setPressing] = useState(false);
  const [screenReader, setScreenReader] = useState<boolean | null>(null);
  const remainingRef = useRef<number | null>(null);
  const deletionKey =
    lastDeletion === null
      ? null
      : `${lastDeletion.kind}:${lastDeletion.id}:${lastDeletion.deletedAt}`;
  const remainingKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (active) setScreenReader(enabled);
      })
      .catch(() => {
        if (active) setScreenReader(false);
      });
    const subscription = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (enabled) => setScreenReader(enabled),
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (remainingKeyRef.current !== deletionKey) {
      remainingKeyRef.current = deletionKey;
      remainingRef.current = null;
    }
    if (lastDeletion === null) return undefined;
    if (remainingRef.current === null) {
      remainingRef.current = Math.max(
        0,
        Date.parse(lastDeletion.deletedAt) + UNDO_VISIBLE_MS - Date.now(),
      );
    }
    if (screenReader !== false || pressing) return undefined;
    const startedAt = Date.now();
    const timer = setTimeout(dismissLastDeletion, remainingRef.current ?? 0);
    return () => {
      clearTimeout(timer);
      remainingRef.current = Math.max(
        0,
        (remainingRef.current ?? 0) - (Date.now() - startedAt),
      );
    };
  }, [deletionKey, lastDeletion, dismissLastDeletion, screenReader, pressing]);

  if (lastDeletion === null) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.layer,
        { bottom: insets.bottom + 92 + (hasSupportEvent ? 84 : 0) },
      ]}
    >
      <View
        style={[styles.toast, largeText ? styles.toastLarge : null]}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel="削除の取り消し"
        onTouchStart={() => setPressing(true)}
        onTouchEnd={() => setPressing(false)}
        onTouchCancel={() => setPressing(false)}
      >
        <Text style={[styles.message, largeText ? styles.messageLarge : null]}>
          {KIND_LABELS[lastDeletion.kind]}「{lastDeletion.label}」を削除しました
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="削除を元に戻す"
          onPress={undoLastDeletion}
          style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}
        >
          <Text style={styles.actionText}>元に戻す</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="削除の通知を閉じる"
          onPress={dismissLastDeletion}
          style={({ pressed }) => [styles.close, pressed ? styles.pressed : null]}
        >
          <Text
            style={styles.closeText}
            maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
          >
            ×
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 60,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceGlassStrong,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    ...shadows.floating,
  },
  toastLarge: {
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  message: {
    flex: 1,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    lineHeight: 19,
  },
  messageLarge: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: '100%',
  },
  action: {
    flexShrink: 0,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  actionText: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  close: {
    width: 28,
    height: 28,
    flexShrink: 0,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  closeText: {
    color: colors.textMuted,
    fontSize: typography.heading.fontSize,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
});
