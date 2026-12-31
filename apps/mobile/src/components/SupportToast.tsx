import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHARACTER_DEFINITIONS } from '@tasmate/core';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useMobileAppStore } from '../stores/appStore';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { arrivalEasing } from '../theme/motion';
import {
  attributeColor,
  colors,
  control,
  motion,
  typography,
  radius,
  shadows,
  spacing,
} from '../theme/tokens';

const KIND_LABELS: Record<string, string> = {
  'consecutive-work': '連続作業のおうえん',
  'long-work': '長時間作業のおうえん',
  'rest-complete': '休憩完了',
};

export function SupportToast() {
  const insets = useSafeAreaInsets();
  const supportEvents = useMobileAppStore((s) => s.supportEvents);
  const acknowledgeSupportEvent = useMobileAppStore((s) => s.acknowledgeSupportEvent);
  const event = supportEvents.find((item) => !item.seen);
  const reduceMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const eventId = event?.id;

  useEffect(() => {
    if (eventId === undefined) return;
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.base,
      easing: arrivalEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [eventId, progress, reduceMotion]);

  if (event === undefined) return null;

  const character =
    CHARACTER_DEFINITIONS.find((definition) => definition.id === event.characterId) ??
    CHARACTER_DEFINITIONS[0];
  const palette = attributeColor(character.attribute);
  const animatedStyle = reduceMotion
    ? undefined
    : {
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [12, 0],
            }),
          },
        ],
      };

  return (
    <View pointerEvents="box-none" style={[styles.layer, { bottom: insets.bottom + 92 }]}>
      <Animated.View style={[styles.toast, animatedStyle]} accessibilityRole="alert">
        <View style={[styles.avatar, { backgroundColor: `${palette}25`, borderColor: palette }]}>
          <Text
            style={[styles.avatarText, { color: palette }]}
            maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
          >
            {character.name.slice(0, 1)}
          </Text>
        </View>
        <View style={styles.body}>
          <Text style={styles.title}>
            {character.name} / {KIND_LABELS[event.kind] ?? 'お知らせ'}
          </Text>
          <Text style={styles.message}>{event.message}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="応援メッセージを閉じる"
          onPress={() => acknowledgeSupportEvent(event.id)}
          style={({ pressed }) => [styles.closeHit, pressed ? styles.pressed : null]}
        >
          <View style={styles.closeGlyph}>
            <Text
              style={styles.closeText}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              ×
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    zIndex: 50,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    ...shadows.floating,
  },
  avatar: {
    width: 40,
    height: 40,
    flexShrink: 0,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  avatarText: {
    fontSize: typography.body.fontSize,
    fontWeight: '900',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  message: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    lineHeight: 19,
  },
  closeHit: {
    width: control.minTouch,
    height: control.minTouch,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  closeGlyph: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  pressed: {
    opacity: 0.7,
  },
  closeText: {
    color: colors.textMuted,
    fontSize: typography.heading.fontSize,
    fontWeight: '800',
  },
});
