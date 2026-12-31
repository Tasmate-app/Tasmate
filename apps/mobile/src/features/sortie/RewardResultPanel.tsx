import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import {
  MATERIAL_NAMES,
  REST_PRESET_MINUTES,
  formatElapsed,
  getItemDefinition,
  recommendedRestMinutes,
  remainingRestSeconds,
  sessionElapsedSeconds,
} from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useNow } from '../../hooks/useNow';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Badge, GameButton, Panel, ProgressBar } from '../../ui';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../../theme/largeText';
import { arrivalEasing } from '../../theme/motion';
import {
  colors,
  motion,
  typography,
  radius,
  shadows,
  spacing,
  withAlpha,
} from '../../theme/tokens';

interface RewardResultPanelProps {
  rewardId: string;
  onClose: () => void;
}

interface RewardChipModel {
  id: string;
  label: string;
  value: string;
  color: string;
  emphasis?: boolean;
}

export function RewardResultPanel({ rewardId, onClose }: RewardResultPanelProps) {
  const rewards = useMobileAppStore((s) => s.rewards);
  const taskRewards = useMobileAppStore((s) => s.taskRewards);
  const sessionHistory = useMobileAppStore((s) => s.sessionHistory);
  const reward = rewards.find((item) => item.id === rewardId);
  const taskReward = taskRewards.find((item) => item.rewardRecordId === rewardId);
  const hasReward = reward !== undefined;
  const reduceMotion = useReducedMotion();
  const bannerProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!hasReward) return;
    if (reduceMotion) {
      bannerProgress.setValue(1);
      return;
    }
    bannerProgress.setValue(0);
    const animation = Animated.timing(bannerProgress, {
      toValue: 1,
      duration: motion.base,
      easing: arrivalEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [bannerProgress, hasReward, reduceMotion, rewardId]);

  if (reward === undefined) return null;

  const droppedItems =
    taskReward === undefined
      ? []
      : [...taskReward.crystals, ...taskReward.materials].flatMap((stack) => {
          const definition = getItemDefinition(stack.itemId);
          return definition === undefined ? [] : [{ definition, quantity: stack.quantity }];
        });

  const rewardChips: RewardChipModel[] = [
    {
      id: 'currency',
      label: '通貨',
      value: `+${reward.finalReward.currency}`,
      color: colors.gold,
    },
    {
      id: 'experience',
      label: '経験値',
      value: `+${reward.finalReward.experience}`,
      color: colors.success,
    },
    ...Object.entries(reward.finalReward.materials).map(([id, amount]) => ({
      id: `material-${id}`,
      label: MATERIAL_NAMES[id] ?? id,
      value: `+${amount ?? 0}`,
      color: colors.primary,
    })),
    ...(taskReward !== undefined
      ? [
          {
            id: 'stardust',
            label: '星屑',
            value: `+${taskReward.stardust}`,
            color: colors.accent,
          },
        ]
      : []),
    ...droppedItems.map(({ definition, quantity }) => ({
      id: `drop-${definition.id}`,
      label: `${definition.icon} ${definition.name}`,
      value: `+${quantity}`,
      color: rarityColor(definition.rarity),
      emphasis: definition.rarity === 'SSR' || definition.rarity === 'UR',
    })),
  ];

  const session = sessionHistory.find((item) => item.id === reward.workSessionId);
  const interrupted = session?.result === 'interrupted';
  const endedAtMs =
    session?.endedAt !== undefined ? Date.parse(session.endedAt) : Date.now();
  const workMinutes =
    session !== undefined ? sessionElapsedSeconds(session, endedAtMs) / 60 : 0;
  const recommendedMinutes = recommendedRestMinutes(workMinutes);
  const bannerAnimatedStyle = reduceMotion
    ? undefined
    : {
        opacity: bannerProgress,
        transform: [
          {
            translateY: bannerProgress.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
        ],
      };

  return (
    <Panel
      title={interrupted ? 'クエスト中断' : 'クエスト完了'}
      eyebrow={interrupted ? 'PAUSED QUEST' : 'QUEST RESULT'}
      tone={interrupted ? 'primary' : 'success'}
    >
      <Animated.View
        style={[styles.banner, interrupted ? styles.bannerPaused : null, bannerAnimatedStyle]}
      >
        <View pointerEvents="none" style={styles.bannerDecor}>
          <View style={styles.bannerGlow} />
        </View>
        <View style={styles.bannerHead}>
          <View style={[styles.bannerIcon, interrupted ? styles.bannerIconPaused : null]}>
            <Text
              style={styles.bannerIconText}
              maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
            >
              {interrupted ? 'Ⅱ' : '✓'}
            </Text>
          </View>
          <View style={styles.bannerTitleBlock}>
            <Text style={styles.bannerEyebrow}>
              {interrupted ? 'MISSION PAUSED' : 'MISSION COMPLETE'}
            </Text>
            <Text style={styles.bannerTitle}>
              {interrupted ? 'ここまでの報酬を確定しました' : '報酬を獲得しました'}
            </Text>
          </View>
        </View>
        <View style={styles.rewardRow}>
          {rewardChips.map((chip, index) => (
            <RewardChip
              key={`${rewardId}-${chip.id}`}
              label={chip.label}
              value={chip.value}
              color={chip.color}
              emphasis={chip.emphasis === true}
              delay={Math.min(index, 4) * 50}
              reduceMotion={reduceMotion}
            />
          ))}
        </View>
        <View style={styles.metaBlock}>
          {taskReward !== undefined && (
            <Text style={styles.meta}>
              判定: キーワード判定 ・ 難易度 {taskReward.aiEvaluation.difficulty}
              {droppedItems.length === 0 ? ' ・ 結晶・素材なし' : ''}
            </Text>
          )}
          <Text style={styles.meta}>{reward.inputSummary}</Text>
          {reward.rewardMultiplier !== undefined && reward.rewardMultiplier !== 1 && (
            <Text style={styles.multiplier}>
              週間継続倍率 ×{reward.rewardMultiplier.toFixed(2)} 適用
            </Text>
          )}
        </View>
      </Animated.View>

      {interrupted ? (
        <Text style={styles.meta}>
          クエストは中断中として保持されています。いつでも再開できます。
        </Text>
      ) : null}

      <GameButton
        label={interrupted ? '中断中のクエスト一覧へ' : 'クエスト一覧に戻る'}
        variant="secondary"
        onPress={onClose}
      />

      {!interrupted && (
        <RestSection
          workMinutes={workMinutes}
          recommendedMinutes={recommendedMinutes}
          sourceSessionId={reward.workSessionId}
        />
      )}
    </Panel>
  );
}

function RestSection({
  workMinutes,
  recommendedMinutes,
  sourceSessionId,
}: {
  workMinutes: number;
  recommendedMinutes: number;
  sourceSessionId: string;
}) {
  const storedRestSession = useMobileAppStore((s) => s.restSession);
  const startRest = useMobileAppStore((s) => s.startRest);
  const skipRest = useMobileAppStore((s) => s.skipRest);
  const restSession =
    storedRestSession?.sourceSessionId === sourceSessionId ? storedRestSession : null;
  const active = restSession?.state === 'active';
  const now = useNow(1000, active);
  const remaining = restSession !== null ? remainingRestSeconds(restSession, now) : 0;

  if (active && restSession !== null) {
    const total = Math.max(1, restSession.plannedMinutes * 60);
    const progress = Math.max(0, Math.min(100, ((total - remaining) / total) * 100));
    return (
      <View style={styles.restBox}>
        <View style={styles.restHead}>
          <Text style={styles.restTitle}>休憩中</Text>
          <Badge label={`${restSession.plannedMinutes}分`} tone="primary" />
        </View>
        <Text style={styles.restTimer}>{formatElapsed(remaining)}</Text>
        <ProgressBar value={progress} color={colors.accent} height={9} />
        <Text style={styles.meta}>時間になると自動で休憩完了になります。</Text>
        <GameButton label="休憩を終える" variant="secondary" onPress={skipRest} />
      </View>
    );
  }

  if (restSession?.state === 'completed') {
    return (
      <View style={styles.restBox}>
        <Text style={styles.restTitle}>休憩完了</Text>
        <Text style={styles.meta}>おつかれさまでした。次のクエストもマイペースに進めましょう。</Text>
      </View>
    );
  }

  return (
    <View style={styles.restBox}>
      <Text style={styles.restTitle}>休憩しましょう</Text>
      <Text style={styles.meta}>
        作業 {Math.round(workMinutes)}分 に対して、{recommendedMinutes}分の休憩がおすすめです。
      </Text>
      <View style={styles.presets}>
        {REST_PRESET_MINUTES.map((minutes) => (
          <GameButton
            key={minutes}
            label={`${minutes}分`}
            size="sm"
            variant={minutes === recommendedMinutes ? 'primary' : 'ghost'}
            onPress={() => startRest(minutes, sourceSessionId)}
            style={styles.preset}
          />
        ))}
      </View>
    </View>
  );
}

function rarityColor(rarity: 'N' | 'R' | 'SR' | 'SSR' | 'UR'): string {
  switch (rarity) {
    case 'R':
      return colors.primaryDark;
    case 'SR':
      return colors.accent;
    case 'SSR':
      return colors.orange;
    case 'UR':
      return colors.danger;
    default:
      return colors.textMuted;
  }
}

function RewardChip({
  label,
  value,
  color,
  emphasis,
  delay,
  reduceMotion,
}: {
  label: string;
  value: string;
  color: string;
  emphasis: boolean;
  delay: number;
  reduceMotion: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.fast,
      delay,
      easing: arrivalEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [delay, progress, reduceMotion]);

  const animatedStyle = reduceMotion
    ? undefined
    : {
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [6, 0],
            }),
          },
        ],
      };
  const emphasisStyle = emphasis
    ? {
        borderColor: color,
        backgroundColor: withAlpha(color, 0.12),
        ...shadows.soft,
      }
    : null;

  return (
    <Animated.View style={[styles.rewardChip, emphasisStyle, animatedStyle]}>
      <View style={[styles.rewardDot, { backgroundColor: color }]} />
      <Text style={styles.rewardLabel}>{label}</Text>
      <Text style={styles.rewardValue}>{value}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.successSoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    padding: spacing.md,
    gap: spacing.sm,
    ...shadows.soft,
  },
  bannerPaused: {
    backgroundColor: colors.primaryPale,
    borderColor: colors.border,
  },
  bannerDecor: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  bannerGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -70,
    top: -80,
    backgroundColor: withAlpha(colors.white, 0.45),
  },
  bannerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bannerIcon: {
    width: 38,
    height: 38,
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.successInk,
  },
  bannerIconPaused: {
    backgroundColor: colors.primaryDark,
  },
  bannerIconText: {
    color: colors.white,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
  },
  bannerTitleBlock: {
    flexShrink: 1,
    minWidth: 0,
    gap: 0,
  },
  bannerEyebrow: {
    color: colors.successInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  bannerTitle: {
    color: colors.successInk,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
  },
  rewardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  rewardChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: withAlpha(colors.success, 0.15),
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  rewardDot: {
    width: 7,
    height: 7,
    flexShrink: 0,
    borderRadius: 4,
  },
  rewardLabel: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  rewardValue: {
    flexShrink: 0,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  metaBlock: {
    gap: 2,
  },
  meta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
  },
  multiplier: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  restBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    gap: spacing.sm,
  },
  restHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  restTitle: {
    flexShrink: 1,
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  restTimer: {
    color: colors.accentInk,
    fontSize: typography.display.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  preset: {
    flexGrow: 1,
  },
});
