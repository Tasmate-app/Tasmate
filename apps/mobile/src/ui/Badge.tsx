import { StyleSheet, Text, View } from 'react-native';
import { colors, typography, radius } from '../theme/tokens';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'running'
  | 'paused'
  | 'success'
  | 'warning'
  | 'danger'
  | 'gold'
  | 'accent'
  | 'pink';

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}

const TONES: Record<BadgeTone, { background: string; color: string; border: string }> = {
  neutral: { background: colors.surfaceAlt, color: colors.textMuted, border: colors.border },
  primary: { background: colors.primarySoft, color: colors.primaryDark, border: colors.borderStrong },
  running: { background: colors.successSoft, color: colors.successInk, border: colors.successBorder },
  paused: { background: colors.warningSoft, color: colors.warningInk, border: colors.warningBorder },
  success: { background: colors.successSoft, color: colors.successInk, border: colors.successBorder },
  warning: { background: colors.warningSoft, color: colors.warningInk, border: colors.warningBorder },
  danger: { background: colors.dangerSoft, color: colors.dangerInk, border: colors.dangerBorder },
  gold: { background: colors.goldSoft, color: colors.goldInk, border: colors.goldBorder },
  accent: { background: colors.accentSoft, color: colors.accentInk, border: colors.accentBorder },
  pink: { background: colors.pinkSoft, color: colors.pinkInk, border: colors.pinkBorder },
};

export function Badge({ label, tone = 'neutral', dot = true }: BadgeProps) {
  const palette = TONES[tone];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      {dot && <View style={[styles.dot, { backgroundColor: palette.color }]} />}
      <Text style={[styles.label, { color: palette.color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    flexShrink: 0,
    opacity: 0.85,
  },
  label: {
    flexShrink: 1,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
});
