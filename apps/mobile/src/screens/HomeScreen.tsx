import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Task } from '@tasmate/types';
import { formatWeekRange, summarizeWeek, toDateKey, weekStartKey } from '@tasmate/core';
import { useMobileAppStore } from '../stores/appStore';
import { ActiveRestPanel } from '../features/sortie/ActiveRestPanel';
import { ActiveSortiePanel } from '../features/sortie/ActiveSortiePanel';
import { InterruptedQuestPanel } from '../features/sortie/InterruptedQuestPanel';
import { QuestBoardPanel } from '../features/sortie/QuestBoardPanel';
import { RewardResultPanel } from '../features/sortie/RewardResultPanel';
import { SortieSetupModal } from '../features/sortie/SortieSetupModal';
import { StopwatchStartModal } from '../features/sortie/StopwatchStartModal';
import { TaskEditorModal } from '../features/sortie/TaskEditorModal';
import { useNow } from '../hooks/useNow';
import {
  GameButton,
  ProgressBar,
  ScreenBackground,
  ScreenHeader,
  screenContent,
} from '../ui';
import {
  colors,
  typography,
  radius,
  resourcePalette,
  shadows,
  spacing,
  withAlpha,
} from '../theme/tokens';

interface EditorState {
  task?: Task;
  date?: string;
}

export function HomeScreen() {
  const tasks = useMobileAppStore((s) => s.tasks);
  const activeSession = useMobileAppStore((s) => s.activeSession);
  const weeklyProgress = useMobileAppStore((s) => s.weeklyProgress);
  const now = useNow(60_000);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [setupTaskId, setSetupTaskId] = useState<string | null>(null);
  const [stopwatchOpen, setStopwatchOpen] = useState(false);
  const [lastRewardId, setLastRewardId] = useState<string | null>(null);

  const todayKey = toDateKey(new Date(now));
  const currentWeekStart = weekStartKey(new Date(now));
  const weekSummary = useMemo(
    () => summarizeWeek(tasks, currentWeekStart),
    [tasks, currentWeekStart],
  );
  const setupTask = tasks.find((task) => task.id === setupTaskId) ?? null;
  const completionRate =
    weekSummary.completionRate === null
      ? '--'
      : `${Math.round(weekSummary.completionRate * 100)}%`;

  const openNewTask = (date?: string) => setEditor({ date });
  const openEditTask = (task: Task) => setEditor({ task });

  return (
    <>
      <ScreenBackground>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            eyebrow="HOME / DAILY QUEST"
            title="ホーム"
            subtitle="クエストを選んで、集中した時間を報酬と成長につなげよう。"
            right={<StreakPill streak={weeklyProgress.currentStreak} />}
          />

          <View style={styles.hero}>
            <View pointerEvents="none" style={styles.heroSky} />
            <View pointerEvents="none" style={styles.heroSun} />
            <View pointerEvents="none" style={styles.heroOrb} />
            <View style={styles.heroTop}>
              <View style={styles.heroTitleWrap}>
                <Text style={styles.heroTitle}>今日の作戦</Text>
                <Text style={styles.heroSub}>{formatWeekRange(currentWeekStart)}</Text>
              </View>
              <View style={styles.heroRate}>
                <Text style={styles.heroRateLabel}>今週の達成率</Text>
                <Text style={styles.heroRateValue}>{completionRate}</Text>
              </View>
            </View>

            <View style={styles.heroProgress}>
              <View style={styles.progressHead}>
                <Text style={styles.progressLabel}>今週の進捗</Text>
                <Text style={styles.progressValue}>
                  {weekSummary.completedTaskCount} / {weekSummary.eligibleTaskCount}件
                </Text>
              </View>
              <ProgressBar
                value={Math.min(100, (weekSummary.completionRate ?? 0) * 100)}
                height={10}
                color={colors.primary}
              />
            </View>

            <View style={styles.heroActions}>
              <GameButton
                label="＋ クエストを追加"
                variant="secondary"
                onPress={() => openNewTask()}
                style={styles.heroAction}
              />
              <GameButton
                label="⏱ 即時開始"
                variant="secondary"
                onPress={() => setStopwatchOpen(true)}
                style={styles.heroAction}
              />
            </View>
          </View>

          {activeSession !== null ? (
            <>
              <ActiveSortiePanel onFinished={setLastRewardId} />
              <InterruptedQuestPanel />
            </>
          ) : (
            <>
              {lastRewardId !== null ? (
                <RewardResultPanel
                  rewardId={lastRewardId}
                  onClose={() => setLastRewardId(null)}
                />
              ) : (
                <ActiveRestPanel />
              )}

              <InterruptedQuestPanel />

              <QuestBoardPanel
                todayKey={todayKey}
                onEditTask={openEditTask}
                onStartTask={(task) => setSetupTaskId(task.id)}
                onCreateTask={openNewTask}
              />
            </>
          )}
        </ScrollView>
      </ScreenBackground>

      <TaskEditorModal
        open={editor !== null}
        task={editor?.task}
        initialDate={editor?.date}
        onClose={() => setEditor(null)}
      />
      <SortieSetupModal
        open={setupTask !== null}
        task={setupTask}
        onClose={() => setSetupTaskId(null)}
      />
      <StopwatchStartModal
        open={stopwatchOpen}
        onClose={() => setStopwatchOpen(false)}
      />
    </>
  );
}

function StreakPill({ streak }: { streak: number }) {
  return (
    <View style={styles.streakPill}>
      <View style={styles.streakIcon}>
        <Text style={styles.streakIconText}>✦</Text>
      </View>
      <Text style={styles.streakValue}>{streak}週連続</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: screenContent,
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.goldSoft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: withAlpha(colors.gold, 0.65),
    paddingHorizontal: 8,
    paddingVertical: 4,
    ...shadows.soft,
  },
  streakIcon: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
  },
  streakIconText: {
    color: colors.goldInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  streakValue: {
    color: resourcePalette.currency.color,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    overflow: 'hidden',
    ...shadows.card,
  },
  heroSky: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 150,
    backgroundColor: colors.primaryPale,
  },
  heroSun: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    right: -52,
    top: -70,
    backgroundColor: withAlpha(colors.gold, 0.16),
  },
  heroOrb: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    left: -48,
    bottom: -54,
    backgroundColor: withAlpha(colors.secondary, 0.1),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  heroTitleWrap: {
    flex: 1,
    gap: 1,
  },
  heroTitle: {
    color: colors.text,
    fontSize: typography.heading.fontSize,
    fontWeight: '900',
  },
  heroSub: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  heroRate: {
    alignItems: 'flex-end',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  heroRateLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  heroRateValue: {
    color: colors.primaryDark,
    fontSize: typography.title.fontSize,
    fontWeight: '900',
    lineHeight: 30,
  },
  heroProgress: {
    gap: spacing.xs,
  },
  progressHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabel: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  progressValue: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  heroAction: {
    flex: 1,
  },
});
