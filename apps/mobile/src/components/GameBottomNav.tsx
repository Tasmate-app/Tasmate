import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { primaryNavigationItems } from '@tasmate/core';
import { MOBILE_NAV_META } from '../features/navigation/navItems';
import { useMobileAppStore } from '../stores/appStore';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import {
  colors,
  control,
  fontWeight,
  radius,
  shadows,
  spacing,
  typography,
  withAlpha,
} from '../theme/tokens';

interface GameBottomNavProps {
  onOpenMenu: () => void;
}

/**
 * コンパクト幅の下部ナビゲーション。
 * 表示設定の先頭4項目を主要行き先として並べ、残りの画面は「メニュー」から開く。
 */
export function GameBottomNav({ onOpenMenu }: GameBottomNavProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const navigationItems = useMobileAppStore((s) => s.settings.navigationItems);
  const items = primaryNavigationItems(navigationItems).map(
    (item) => MOBILE_NAV_META[item.id],
  );
  const onMenuRoute = items.every((item) => item.href !== pathname);

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      <View accessibilityRole="tablist" style={styles.row}>
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityLabel={`${item.label}（${item.dish}）`}
              accessibilityState={{ selected: active }}
              android_ripple={{ color: withAlpha(colors.primary, 0.16) }}
              onPress={() => router.navigate(item.href)}
              style={({ pressed }) => [
                styles.item,
                active ? styles.itemActive : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <View style={[styles.iconWrap, active ? styles.iconWrapActive : null]}>
                <Text
                  style={[styles.glyph, active ? styles.glyphActive : null]}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  {item.glyph}
                </Text>
              </View>
              <Text style={[styles.label, active ? styles.labelActive : null]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="メニュー"
          accessibilityHint="ほかの画面の一覧を開く"
          accessibilityState={{ selected: onMenuRoute }}
          android_ripple={{ color: withAlpha(colors.primary, 0.16) }}
          onPress={onOpenMenu}
          style={({ pressed }) => [
            styles.item,
            onMenuRoute ? styles.itemActive : null,
            pressed ? styles.pressed : null,
          ]}
        >
          <View style={[styles.iconWrap, onMenuRoute ? styles.iconWrapActive : null]}>
            <Text
              style={[styles.glyph, onMenuRoute ? styles.glyphActive : null]}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              ☰
            </Text>
          </View>
          <Text style={[styles.label, onMenuRoute ? styles.labelActive : null]}>
            メニュー
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.tight,
    paddingHorizontal: spacing.xs,
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.xxs,
  },
  item: {
    flex: 1,
    minHeight: control.navItemHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  iconWrap: {
    minWidth: 30,
    minHeight: 22,
    paddingHorizontal: spacing.tight,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primaryDark,
  },
  glyph: {
    color: colors.textSubtle,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.bold,
    includeFontPadding: false,
  },
  glyphActive: {
    color: colors.onPrimary,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: fontWeight.bold,
    textAlign: 'center',
  },
  labelActive: {
    color: colors.primaryDark,
  },
  pressed: {
    opacity: 0.72,
  },
});
