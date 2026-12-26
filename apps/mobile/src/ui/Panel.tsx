import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLargeText } from '../hooks/useLargeText';
import { colors, radius, shadows, spacing, typography } from '../theme/tokens';

export type PanelTone = 'default' | 'primary' | 'secondary' | 'accent' | 'gold' | 'success' | 'danger';

interface PanelProps {
  title?: string;
  eyebrow?: string;
  subtitle?: string;
  right?: ReactNode;
  accentColor?: string;
  tone?: PanelTone;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

const TONE_COLORS: Record<PanelTone, string> = {
  default: colors.primary,
  primary: colors.primary,
  secondary: colors.secondary,
  accent: colors.accent,
  gold: colors.gold,
  success: colors.success,
  danger: colors.danger,
};

export function Panel({
  title,
  eyebrow,
  subtitle,
  right,
  accentColor,
  tone = 'default',
  children,
  style,
}: PanelProps) {
  const accent = accentColor ?? TONE_COLORS[tone];
  const largeText = useLargeText();
  return (
    <View style={[styles.panel, style]}>
      <View pointerEvents="none" style={styles.decor}>
        <View style={styles.sheen} />
        <View style={[styles.accent, { backgroundColor: accent }]} />
      </View>
      {(title !== undefined || eyebrow !== undefined || right !== undefined) && (
        <View style={[styles.header, largeText ? styles.headerStacked : null]}>
          <View style={[styles.headerText, largeText ? styles.headerTextStacked : null]}>
            {eyebrow !== undefined && (
              <View style={styles.eyebrowRow}>
                <View style={[styles.eyebrowDot, { backgroundColor: accent }]} />
                <Text style={[styles.eyebrow, { color: accent }]}>{eyebrow}</Text>
              </View>
            )}
            {title !== undefined && <Text style={styles.title}>{title}</Text>}
            {subtitle !== undefined && <Text style={styles.subtitle}>{subtitle}</Text>}
          </View>
          {right !== undefined && (
            <View style={largeText ? styles.rightStacked : undefined}>{right}</View>
          )}
        </View>
      )}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    ...shadows.card,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    right: -78,
    top: -100,
    backgroundColor: colors.primaryPale,
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: spacing.lg,
    bottom: spacing.lg,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    opacity: 0.9,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  headerStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  headerTextStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  rightStacked: {
    alignSelf: 'flex-start',
  },
  eyebrowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  eyebrowDot: {
    width: 12,
    height: 3,
    borderRadius: 2,
  },
  eyebrow: {
    flexShrink: 1,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  title: {
    color: colors.text,
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
    lineHeight: 23,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 16,
  },
  body: {
    gap: spacing.md,
  },
});
