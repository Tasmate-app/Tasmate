import { useMemo } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  CHARACTER_DEFINITIONS,
  DESTINATIONS,
  MATERIAL_NAMES,
  characterMaterialDefinitions,
  formatElapsed,
  sessionTotalElapsedSeconds,
} from '@tasmate/core';
import { useNow } from '../../hooks/useNow';
import { useLargeText } from '../../hooks/useLargeText';
import { useMobileAppStore } from '../../stores/appStore';
import { Badge, GameButton, Panel, ProgressBar } from '../../ui';
import { colors, typography, radius, shadows, spacing, withAlpha } from '../../theme/tokens';

export function ActiveSortiePanel({
  onFinished,
}: {
  onFinished: (rewardId: string | null) => void;
}) {
  const activeSession = useMobileAppStore((s) => s.activeSession);
  const tasks = useMobileAppStore((s) => s.tasks);
  const facilities = useMobileAppStore((s) => s.facilities);
  const pauseSession = useMobileAppStore((s) => s.pauseSession);
  const resumeSession = useMobileAppStore((s) => s.resumeSession);
  const finishSession = useMobileAppStore((s) => s.finishSession);
  const interruptSession = useMobileAppStore((s) => s.interruptSession);
  const cancelSession = useMobileAppStore((s) => s.cancelSession);

  const now = useNow(500, activeSession?.state === 'running');
  const largeText = useLargeText();
  const elapsed = useMemo(
    () => sessionTotalElapsedSeconds(activeSession, now),
    [activeSession, now],
  );

  if (activeSession === null) return null;

  const task = tasks.find((item) => item.id === activeSession.taskId);
  const destination = DESTINATIONS.find((item) => item.id === activeSession.destinationId);
  const materialDefinitions =
    destination?.materialCharacterId !== undefined
      ? characterMaterialDefinitions(destination.materialCharacterId)
      : [];
  const stopwatch = activeSession.timerMode === 'stopwatch';
  const totalSeconds = (task?.estimatedMinutes ?? 25) * 60;
  const remaining = Math.max(0, totalSeconds - elapsed);
  const progress = totalSeconds > 0 ? Math.min(100, (elapsed / totalSeconds) * 100) : 0;
  const runningFacilities = facilities.filter((facility) => facility.enabled).length;
  const dispatched = activeSession.assignedCharacterIds
    .map((id) => CHARACTER_DEFINITIONS.find((definition) => definition.id === id)?.name ?? id)
    .join('、');

  const finish = () => {
    onFinished(finishSession());
  };

  const interrupt = () => {
    onFinished(interruptSession());
  };

  const confirmCancel = () => {
    // Web の確認ダイアログと同じ文言・ボタン順に揃える
    Alert.alert('出撃を取り消す', '作業記録と報酬は保存されません。取り消しますか？', [
      { text: '続ける', style: 'cancel' },
      { text: '取り消す', style: 'destructive', onPress: () => cancelSession() },
    ]);
  };

  return (
    <Panel title="探索中" eyebrow="ACTIVE SORTIE" accentColor={colors.primary}>
      <View style={[styles.titleRow, largeText ? styles.titleRowStacked : null]}>
        <View style={[styles.titleBlock, largeText ? styles.titleBlockStacked : null]}>
          <Text style={styles.taskTitle}>{task?.title ?? '削除されたクエスト'}</Text>
          <Text style={styles.meta}>
            {destination?.name ?? '探索先不明'} / {dispatched}
          </Text>
        </View>
        <Badge
          label={activeSession.state === 'running' ? '作業中' : '一時停止中'}
          tone={activeSession.state === 'running' ? 'running' : 'paused'}
        />
      </View>

      <View style={styles.timerBox}>
        <View pointerEvents="none" style={styles.timerDecor}>
          <View style={styles.timerGlow} />
          <View style={styles.timerRing} />
        </View>
        <Text style={styles.timerLabel}>MISSION TIMER</Text>
        <Text style={styles.timer} accessibilityLiveRegion="polite">
          {formatElapsed(elapsed)}
        </Text>
        <Text style={styles.timerSub}>
          {stopwatch
            ? 'ストップウォッチ（予定時間なし）'
            : `予定 ${task?.estimatedMinutes ?? 25}分 ・ 残り ${formatElapsed(remaining)} ・ ${Math.round(progress)}%`}
        </Text>
        {!stopwatch && (
          <View style={styles.timerProgress}>
            <ProgressBar value={progress} height={12} />
          </View>
        )}
        <View style={[styles.timerStats, largeText ? styles.timerStatsStacked : null]}>
          <View style={styles.timerStat}>
            <Text style={styles.timerStatLabel}>稼働施設</Text>
            <Text style={styles.timerStatValue}>{runningFacilities}件</Text>
          </View>
          <View style={[styles.timerDivider, largeText ? styles.timerDividerStacked : null]} />
          <View style={styles.timerStat}>
            <Text style={styles.timerStatLabel}>探索先</Text>
            <Text style={[styles.timerStatValue, styles.timerStatValueCenter]}>
              {destination?.name ?? '不明'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        {activeSession.state === 'running' ? (
          <GameButton label="一時停止" variant="secondary" onPress={pauseSession} style={styles.action} />
        ) : (
          <GameButton label="再開" onPress={resumeSession} style={styles.action} />
        )}
        <GameButton
          label="完了して終了"
          variant="success"
          onPress={finish}
          style={styles.action}
        />
      </View>
      <View style={styles.actions}>
        <GameButton
          label="中断"
          variant="secondary"
          onPress={interrupt}
          style={styles.action}
        />
        <GameButton
          label="取り消し（記録なし）"
          variant="danger"
          onPress={confirmCancel}
          style={styles.action}
        />
      </View>

      {destination !== undefined && (
        <View style={styles.materials}>
          <Text style={styles.materialsTitle}>入手候補</Text>
          <Text style={styles.meta}>
            かけら：
            {Object.entries(destination.availableMaterials)
              .map(([id, ratio]) => `${MATERIAL_NAMES[id] ?? id} ${Math.round((ratio ?? 0) * 100)}%`)
              .join(' / ')}
          </Text>
          {materialDefinitions.length > 0 && (
            <Text style={styles.meta}>
              専用素材：
              {materialDefinitions
                .map((definition) => `${definition.icon} ${definition.name}`)
                .join(' / ')}
              （どちらか1個）
            </Text>
          )}
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  titleRowStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  titleBlockStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  taskTitle: {
    color: colors.text,
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
  },
  timerBox: {
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryPale,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginVertical: spacing.xs,
    ...shadows.soft,
  },
  timerDecor: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  timerGlow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -110,
    right: -46,
    backgroundColor: withAlpha(colors.primary, 0.12),
  },
  timerRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -66,
    left: -34,
    borderWidth: 14,
    borderColor: withAlpha(colors.primary, 0.1),
  },
  timerLabel: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.4,
  },
  timer: {
    color: colors.text,
    fontSize: typography.display.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
    lineHeight: 56,
  },
  timerSub: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  timerProgress: {
    width: '100%',
  },
  timerStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    width: '100%',
    marginTop: spacing.xs,
  },
  timerStatsStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  timerStat: {
    alignItems: 'center',
    gap: 1,
    flexShrink: 1,
  },
  timerDivider: {
    width: 1,
    height: 22,
    backgroundColor: colors.border,
  },
  timerDividerStacked: {
    width: '100%',
    height: 1,
  },
  timerStatLabel: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  timerStatValue: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  timerStatValueCenter: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  materials: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    gap: 2,
  },
  materialsTitle: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
});
