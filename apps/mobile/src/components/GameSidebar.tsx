import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { visibleNavigationItems } from '@tasmate/core';
import brandIcon from '../../assets/icon.png';
import { MOBILE_NAV_META, type MobileNavItemMeta } from '../features/navigation/navItems';
import { useMobileAppStore } from '../stores/appStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import {
  control,
  colors,
  typography,
  fontWeight,
  radius,
  shadows,
  spacing,
  withAlpha,
} from '../theme/tokens';

const DOCKED_WIDTH = control.sidebarWidth;
const MIN_OVERLAY_WIDTH = 264;
const MAX_OVERLAY_WIDTH = 340;

interface GameSidebarProps {
  docked: boolean;
  open?: boolean;
  onClose?: () => void;
}

interface SidebarContentProps {
  pathname: string;
  items: MobileNavItemMeta[];
  showClose: boolean;
  reduceMotion: boolean;
  onNavigate: (href: MobileNavItemMeta['href']) => void;
  onEdit: () => void;
  onClose?: () => void;
}

function SidebarContent({
  pathname,
  items,
  showClose,
  reduceMotion,
  onNavigate,
  onEdit,
  onClose,
}: SidebarContentProps) {
  return (
    <View style={styles.content}>
      <View style={styles.brandRow}>
        <Image
          source={brandIcon}
          style={styles.brandMark}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <View style={styles.brandText}>
          <Text style={styles.brandWord}>Tasmate</Text>
          <Text style={styles.brandSub}>STUDY QUEST / MENU</Text>
        </View>
        {showClose && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="メニューを閉じる"
            hitSlop={8}
            android_ripple={{ color: colors.primarySoft, borderless: true }}
            onPress={onClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
            ]}
          >
            <Text
              style={styles.closeGlyph}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              ×
            </Text>
          </Pressable>
        )}
      </View>

      <View style={styles.sectionRow}>
        <View style={styles.sectionDot} />
        <Text style={styles.sectionLabel}>すべての画面</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.itemList}
        showsVerticalScrollIndicator={false}
      >
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="link"
              accessibilityLabel={`${item.label}（${item.dish}）`}
              accessibilityState={{ selected: active }}
              android_ripple={{ color: withAlpha(colors.primary, 0.16) }}
              onPress={() => onNavigate(item.href)}
              style={({ pressed }) => [
                styles.item,
                active ? styles.itemActive : null,
                pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
              ]}
            >
              {active && <View style={styles.activeBar} />}
              <View style={[styles.iconWrap, active ? styles.iconWrapActive : null]}>
                <Text
                  style={[styles.glyph, active ? styles.glyphActive : null]}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  {item.glyph}
                </Text>
              </View>
              <View style={styles.labelWrap}>
                <Text style={[styles.label, active ? styles.labelActive : null]}>
                  {item.label}
                </Text>
                <Text style={[styles.dish, active ? styles.dishActive : null]}>
                  {item.dish}
                </Text>
              </View>
              <Text
                style={[styles.chevron, active ? styles.chevronActive : null]}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                ›
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="サイドバーの表示項目を編集"
          android_ripple={{ color: colors.primarySoft }}
          onPress={onEdit}
          style={({ pressed }) => [
            styles.editButton,
            pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
          ]}
        >
          <Text
            style={styles.editGlyph}
            maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
          >
            ✎
          </Text>
          <Text style={styles.editLabel}>表示を編集</Text>
        </Pressable>
        <Text style={styles.footerNote}>
          下部ナビとメニューの項目は設定から変更できます。
        </Text>
      </View>
    </View>
  );
}

export function GameSidebar({ docked, open = false, onClose }: GameSidebarProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const pathname = usePathname();
  const navigationItems = useMobileAppStore((s) => s.settings.navigationItems);
  const reduceMotion = useReducedMotion();

  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;
  const items = useMemo(
    () =>
      visibleNavigationItems(navigationItems).map((item) => MOBILE_NAV_META[item.id]),
    [navigationItems],
  );

  useEffect(() => {
    if (docked) return;
    Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: reduceMotion ? 0 : open ? 240 : 180,
      useNativeDriver: true,
    }).start();
  }, [docked, open, progress, reduceMotion]);

  useEffect(() => {
    if (docked || !open) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose?.();
      return true;
    });
    return () => subscription.remove();
  }, [docked, onClose, open]);

  const handleNavigate = (href: MobileNavItemMeta['href']) => {
    onClose?.();
    router.navigate(href);
  };

  const handleEdit = () => {
    onClose?.();
    router.push('/settings');
  };

  if (docked) {
    return (
      <View
        style={[
          styles.docked,
          {
            width: DOCKED_WIDTH + insets.left,
            paddingTop: insets.top + spacing.sm,
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
          },
        ]}
      >
        <SidebarContent
          pathname={pathname}
          items={items}
          showClose={false}
          reduceMotion={reduceMotion}
          onNavigate={handleNavigate}
          onEdit={handleEdit}
        />
      </View>
    );
  }

  const panelWidth = Math.min(
    MAX_OVERLAY_WIDTH,
    Math.max(MIN_OVERLAY_WIDTH, width * 0.82),
  );
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-panelWidth, 0],
  });
  const backdropOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={open ? 'box-none' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="メニューを閉じる"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal={open}
        style={[
          styles.panel,
          {
            width: panelWidth,
            paddingTop: insets.top + spacing.sm,
            paddingLeft: spacing.md + insets.left,
            paddingRight: spacing.md,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            transform: [{ translateX }],
          },
        ]}
      >
        <View pointerEvents="none" style={styles.panelDecor}>
          <View style={styles.panelSheen} />
        </View>
        <SidebarContent
          pathname={pathname}
          items={items}
          showClose
          reduceMotion={reduceMotion}
          onNavigate={handleNavigate}
          onEdit={handleEdit}
          onClose={onClose}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  docked: {
    width: DOCKED_WIDTH,
    backgroundColor: colors.surfaceGlassStrong,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingHorizontal: spacing.md,
    ...shadows.card,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.surfaceGlassStrong,
    borderTopRightRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    borderRightWidth: 1,
    borderRightColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    ...shadows.floating,
  },
  panelDecor: {
    ...StyleSheet.absoluteFill,
    borderTopRightRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  panelSheen: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.primaryPale,
  },
  backdrop: {
    backgroundColor: colors.overlay,
  },
  content: {
    flex: 1,
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandMark: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  brandText: {
    flex: 1,
    gap: 1,
  },
  brandWord: {
    color: colors.text,
    fontSize: typography.body.fontSize,
      fontWeight: fontWeight.bold,

    letterSpacing: 0.2,
  },
  brandSub: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
      fontWeight: fontWeight.bold,

    letterSpacing: 1.1,
  },
  closeButton: {
    width: control.minTouch,
    height: control.minTouch,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  closeGlyph: {
    color: colors.primaryDark,
    fontSize: typography.heading.fontSize,
    fontWeight: fontWeight.bold,
    lineHeight: 22,
    includeFontPadding: false,
  },

  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
  },
  sectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  sectionLabel: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
      fontWeight: fontWeight.bold,

    letterSpacing: 1.2,
  },
  scroll: {
    flex: 1,
  },
  itemList: {
    gap: 6,
    paddingVertical: spacing.xs,
  },
  item: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: colors.primary,
  },
  pressed: {
    opacity: 0.76,
  },
  pressedScale: {
    transform: [{ scale: 0.985 }],
  },
  iconWrap: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: withAlpha(colors.borderStrong, 0.55),
  },
  iconWrapActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDeep,
    ...shadows.glow,
  },
  glyph: {
    color: colors.navInactive,
    fontSize: typography.body.fontSize,
      fontWeight: fontWeight.bold,

  },
  glyphActive: {
    color: colors.onPrimary,
  },
  labelWrap: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  label: {
    color: colors.textMuted,
    fontSize: typography.bodySmall.fontSize,
      fontWeight: fontWeight.bold,

  },
  labelActive: {
    color: colors.primaryDark,
  },
  dish: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
  dishActive: {
    color: colors.primaryDark,
  },
  chevron: {
    color: colors.textSubtle,
    fontSize: typography.body.fontSize,
      fontWeight: fontWeight.bold,

  },
  chevronActive: {
    color: colors.primaryDark,
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  editButton: {
    minHeight: control.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  editGlyph: {
    color: colors.primaryDark,
    fontSize: typography.bodySmall.fontSize,
      fontWeight: fontWeight.bold,

  },
  editLabel: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
      fontWeight: fontWeight.bold,

  },
  footerNote: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
    lineHeight: 15,
    textAlign: 'center',
  },
});