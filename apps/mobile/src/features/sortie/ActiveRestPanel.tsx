import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { formatElapsed, remainingRestSeconds } from '@tasmate/core';
import { useNow } from '../../hooks/useNow';
import { useMobileAppStore } from '../../stores/appStore';
import { GameButton, Panel, ProgressBar } from '../../ui';
import { colors, typography, spacing, withAlpha } from '../../theme/tokens';

export function ActiveRestPanel() {
  const restSession = useMobileAppStore((s) => s.restSession);
  const skipRest = useMobileAppStore((s) => s.skipRest);
  const active = restSession?.state === 'active';
  const now = useNow(1000, active);
  const { fontScale } = useWindowDimensions();

  if (restSession === null || restSession.state !== 'active') return null;

  const total = Math.max(1, restSession.plannedMinutes * 60);
  const remaining = remainingRestSeconds(restSession, now);
  const progress = Math.max(0, Math.min(100, ((total - remaining) / total) * 100));
  // 表示用タイマー文字の行送りを基準に、文字拡大率へ比例してリングを広げる
  const ringSize = Math.max(160, Math.ceil(typography.display.lineHeight * fontScale * 4));

  return (
    <Panel title="休憩中" eyebrow="BREAK TIME" accentColor={colors.accent}>
      <View style={styles.body}>
        <View pointerEvents="none" style={styles.decor}>
          <View style={styles.glow} />
        </View>
        <View
          style={[
            styles.timerRing,
            { width: ringSize, height: ringSize, borderRadius: ringSize / 2 },
          ]}
        >
          <Text style={styles.timer}>{formatElapsed(remaining)}</Text>
        </View>
        <ProgressBar value={progress} color={colors.accent} height={9} />
        <Text style={styles.note}>
          設定した時間になると自動で完了します。早めに終えることもできます。
        </Text>
        <GameButton label="休憩を終える" variant="secondary" onPress={skipRest} />
      </View>
    </Panel>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  decor: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -100,
    right: -60,
    backgroundColor: withAlpha(colors.accent, 0.1),
  },
  timerRing: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    borderWidth: 2,
    borderColor: withAlpha(colors.accent, 0.32),
    padding: spacing.sm,
  },
  timer: {
    color: colors.accentInk,
    fontSize: typography.display.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 17,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
