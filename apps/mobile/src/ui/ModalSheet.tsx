import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import { colors, control, layout, typography, radius, shadows, spacing } from '../theme/tokens';

interface ModalSheetProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  eyebrow?: string;
  onClose: () => void;
  children: ReactNode;
}

export function ModalSheet({
  visible,
  title,
  subtitle,
  eyebrow = 'COMMAND',
  onClose,
  children,
}: ModalSheetProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.overlay,
          { paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="閉じる"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
          <View pointerEvents="none" style={styles.decor}>
            <View style={styles.sheen} />
          </View>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowDot} />
                <Text style={styles.eyebrow}>{eyebrow}</Text>
              </View>
              <Text style={styles.title}>{title}</Text>
              {subtitle !== undefined && <Text style={styles.subtitle}>{subtitle}</Text>}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="閉じる"
              onPress={onClose}
              style={({ pressed }) => [
                styles.close,
                pressed ? styles.pressed : null,
              ]}
            >
              <Text
                style={styles.closeText}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                ×
              </Text>
            </Pressable>
          </View>
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  sheet: {
    width: '100%',
    maxWidth: layout.modalMaxWidth,
    alignSelf: 'center',
    maxHeight: '94%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    ...shadows.floating,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    right: -100,
    top: -140,
    backgroundColor: colors.primaryPale,
  },
  handle: {
    alignSelf: 'center',
    width: 46,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  headerText: {
    flex: 1,
  },
  scroll: {
    flexShrink: 1,
  },
  eyebrowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  eyebrowDot: {
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  eyebrow: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  title: {
    color: colors.text,
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
    lineHeight: 26,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
    marginTop: 2,
  },
  close: {
    width: control.minTouch,
    height: control.minTouch,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryPale,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.7,
  },
  closeText: {
    color: colors.textMuted,
    fontSize: typography.heading.fontSize,
    fontWeight: '800',
    marginTop: -2,
  },
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
});
