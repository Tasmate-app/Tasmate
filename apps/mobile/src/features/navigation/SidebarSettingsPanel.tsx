import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PINNED_MOBILE_NAV_ITEM_ID } from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { GameButton, Panel } from '../../ui';
import { useLargeText } from '../../hooks/useLargeText';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../../theme/largeText';
import { colors, control, typography, fontWeight, radius, spacing, withAlpha } from '../../theme/tokens';
import { MOBILE_NAV_META } from './navItems';

export function SidebarSettingsPanel() {
  const navigationItems = useMobileAppStore((s) => s.settings.navigationItems);
  const setNavigationItemVisible = useMobileAppStore((s) => s.setNavigationItemVisible);
  const moveNavigationItem = useMobileAppStore((s) => s.moveNavigationItem);
  const resetNavigationItems = useMobileAppStore((s) => s.resetNavigationItems);
  const largeText = useLargeText();

  return (
    <Panel
      title="ナビゲーション"
      eyebrow="NAVIGATION"
      subtitle="表示する項目と並び順を変更できます。ホームは常に表示されます。"
      tone="secondary"
    >
      <View style={styles.list}>
        {navigationItems.map((item, index) => {
          const meta = MOBILE_NAV_META[item.id];
          const pinned = item.id === PINNED_MOBILE_NAV_ITEM_ID;
          return (
            <View
              key={item.id}
              style={[
                styles.row,
                largeText ? styles.rowStacked : null,
                item.visible ? null : styles.rowHidden,
              ]}
            >
              <View
                style={[
                  styles.glyphBox,
                  item.visible ? styles.glyphBoxVisible : null,
                ]}
              >
                <Text
                  style={[
                    styles.glyph,
                    item.visible ? styles.glyphVisible : null,
                  ]}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  {meta.glyph}
                </Text>
              </View>

              <View style={[styles.textWrap, largeText ? styles.textWrapStacked : null]}>
                <Text style={styles.label}>{meta.label}</Text>
                <Text style={styles.dish}>{meta.dish}</Text>
              </View>

              <View style={[styles.actions, largeText ? styles.actionsStacked : null]}>
                <MoveButton
                  direction="up"
                  label={meta.label}
                  disabled={index === 0}
                  onPress={() => moveNavigationItem(item.id, 'up')}
                />
                <MoveButton
                  direction="down"
                  label={meta.label}
                  disabled={index === navigationItems.length - 1}
                  onPress={() => moveNavigationItem(item.id, 'down')}
                />
                {pinned ? (
                  <View style={styles.pinnedBadge}>
                    <Text style={styles.pinnedText}>固定</Text>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="switch"
                    accessibilityLabel={`${meta.label}を表示`}
                    accessibilityState={{ checked: item.visible }}
                    onPress={() => setNavigationItemVisible(item.id, !item.visible)}
                    style={({ pressed }) => [
                      styles.toggle,
                      item.visible ? styles.toggleOn : styles.toggleOff,
                      pressed ? styles.pressed : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.toggleText,
                        item.visible ? styles.toggleTextOn : styles.toggleTextOff,
                      ]}
                    >
                      {item.visible ? '表示' : '非表示'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <GameButton
        label="初期配置に戻す"
        variant="secondary"
        size="sm"
        onPress={resetNavigationItems}
      />
      <Text style={styles.note}>
        スマートフォン幅では、表示中の先頭4項目が下部ナビに並びます。5項目目以降や非表示にした画面は「メニュー」から開けます。
      </Text>
    </Panel>
  );
}

function MoveButton({
  direction,
  label,
  disabled,
  onPress,
}: {
  direction: 'up' | 'down';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}を${direction === 'up' ? '上' : '下'}へ移動`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.moveButton,
        disabled ? styles.moveButtonDisabled : null,
        pressed && !disabled ? styles.pressed : null,
      ]}
    >
      <Text
        style={[styles.moveGlyph, disabled ? styles.moveGlyphDisabled : null]}
        maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
      >
        {direction === 'up' ? '▲' : '▼'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  rowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  rowHidden: {
    opacity: 0.62,
    borderStyle: 'dashed',
  },
  glyphBox: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: withAlpha(colors.borderStrong, 0.55),
  },
  glyphBoxVisible: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDeep,
  },
  glyph: {
    color: colors.textSubtle,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.bold,
  },
  glyphVisible: {
    color: colors.onPrimary,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  textWrapStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  label: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: fontWeight.bold,
  },
  dish: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionsStacked: {
    flexWrap: 'wrap',
  },
  moveButton: {
    width: control.minTouch,
    height: control.minTouch,
    flexShrink: 0,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  moveButtonDisabled: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
  moveGlyph: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
  moveGlyphDisabled: {
    color: colors.textSubtle,
  },
  toggle: {
    minWidth: 56,
    minHeight: control.minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
  },
  toggleOn: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  toggleOff: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
  },
  toggleText: {
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
  toggleTextOn: {
    color: colors.primaryDark,
  },
  toggleTextOff: {
    color: colors.textSubtle,
  },
  pinnedBadge: {
    minWidth: 56,
    minHeight: control.minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  pinnedText: {
    color: colors.goldInk,
    fontSize: typography.caption.fontSize,
    fontWeight: fontWeight.bold,
  },
  pressed: {
    opacity: 0.72,
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 19,
  },
});