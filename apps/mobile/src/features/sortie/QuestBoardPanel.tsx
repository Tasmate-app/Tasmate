import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Task } from '@tasmate/types';
import {
  WEEKDAY_LABELS,
  formatShortDateLabel,
  formatWeekRange,
  getWeekDates,
  isDateKeyInWeek,
  isRecurringQuest,
  nextWeekStartKey,
  parseDateKey,
  previousWeekStartKey,
  selectQuestBoardTasks,
  taskScheduledDateKey,
  toDateKey,
  weekStartKey,
  weekdayNumber,
  type QuestBoardFilter,
} from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useLargeText } from '../../hooks/useLargeText';
import { Badge, EmptyState, GameButton, Panel, QuestCard } from '../../ui';
import { categoryColor, taskScheduleLabel, taskTimeLabel } from '../../lib/taskMeta';
import { colors, typography, radius, spacing } from '../../theme/tokens';

interface BoardView {
  filter: QuestBoardFilter;
  weekStart: string;
  showRecurring: boolean;
}

interface QuestBoardPanelProps {
  todayKey: string;
  onEditTask: (task: Task) => void;
  onStartTask: (task: Task) => void;
  onCreateTask: (date?: string) => void;
}

function createBoardView(todayKey: string): BoardView {
  return {
    filter: { kind: 'day', dateKey: todayKey },
    weekStart: weekStartKey(parseDateKey(todayKey)),
    showRecurring: false,
  };
}

/** 日付ごとに整理したクエストボード。繰り返しは既定で非表示にする */
export function QuestBoardPanel({
  todayKey,
  onEditTask,
  onStartTask,
  onCreateTask,
}: QuestBoardPanelProps) {
  const tasks = useMobileAppStore((s) => s.tasks);
  const { width: windowWidth } = useWindowDimensions();
  const largeText = useLargeText();
  const [view, setView] = useState<BoardView>(() => createBoardView(todayKey));

  const days = useMemo(() => getWeekDates(view.weekStart), [view.weekStart]);
  const compactDays = windowWidth <= 420;
  const dayRows = useMemo(
    () =>
      compactDays
        ? [days.slice(0, 4), days.slice(4)].filter((row) => row.length > 0)
        : [days],
    [compactDays, days],
  );
  const board = useMemo(
    () =>
      selectQuestBoardTasks(tasks, view.filter, {
        todayKey,
        showRecurring: view.showRecurring,
      }),
    [tasks, view.filter, view.showRecurring, todayKey],
  );
  const counts = useMemo(() => {
    const options = { todayKey, showRecurring: view.showRecurring };
    return {
      days: Object.fromEntries(
        days.map((day) => {
          const dateKey = toDateKey(day);
          return [
            dateKey,
            selectQuestBoardTasks(tasks, { kind: 'day', dateKey }, options).tasks.length,
          ];
        }),
      ) as Record<string, number>,
      unscheduled: selectQuestBoardTasks(tasks, { kind: 'unscheduled' }, options).tasks.length,
    };
  }, [tasks, days, todayKey, view.showRecurring]);

  const changeWeek = (targetWeekStart: string) => {
    const dateKey = isDateKeyInWeek(todayKey, targetWeekStart) ? todayKey : targetWeekStart;
    setView((prev) => ({
      ...prev,
      weekStart: targetWeekStart,
      filter: { kind: 'day', dateKey },
    }));
  };

  const emptyMessage =
    view.filter.kind === 'unscheduled'
      ? '日程未定のクエストはありません。'
      : 'この日のクエストはありません。';

  return (
    <Panel
      title="クエストボード"
      eyebrow="QUEST BOARD"
      subtitle="日付ごとに選んで出撃準備へ。"
      tone="primary"
      right={
        <GameButton
          label="＋ 追加"
          size="sm"
          variant="ghost"
          onPress={() =>
            onCreateTask(view.filter.kind === 'day' ? view.filter.dateKey : undefined)
          }
        />
      }
    >
      <View style={[styles.weekToolbar, largeText ? styles.weekToolbarLarge : null]}>
        <GameButton
          label="‹"
          size="sm"
          variant="secondary"
          accessibilityLabel="前の週"
          onPress={() => changeWeek(previousWeekStartKey(view.weekStart))}
        />
        <GameButton
          label="今週"
          size="sm"
          variant="ghost"
          onPress={() => changeWeek(weekStartKey(new Date()))}
        />
        <GameButton
          label="›"
          size="sm"
          variant="secondary"
          accessibilityLabel="次の週"
          onPress={() => changeWeek(nextWeekStartKey(view.weekStart))}
        />
        <Text style={[styles.weekRange, largeText ? styles.weekRangeLarge : null]}>
          {formatWeekRange(view.weekStart)}
        </Text>
      </View>

      <View style={styles.dayStrip}>
        {dayRows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={[styles.dayStripRow, largeText ? styles.dayStripRowLarge : null]}
          >
            {row.map((day) => {
              const dateKey = toDateKey(day);
              const selected = view.filter.kind === 'day' && view.filter.dateKey === dateKey;
              const isToday = dateKey === todayKey;
              return (
                <Pressable
                  key={dateKey}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${formatShortDateLabel(dateKey)} ${counts.days[dateKey] ?? 0}件`}
                  onPress={() =>
                    setView((prev) => ({ ...prev, filter: { kind: 'day', dateKey } }))
                  }
                  style={({ pressed }) => [
                    styles.dayChip,
                    largeText ? styles.dayChipLarge : null,
                    selected ? styles.dayChipSelected : null,
                    isToday ? styles.dayChipToday : null,
                    pressed ? styles.pressed : null,
                  ]}
                >
                  <Text style={[styles.dayWeekday, selected ? styles.dayTextSelected : null]}>
                    {WEEKDAY_LABELS[weekdayNumber(day) - 1]}
                  </Text>
                  <Text style={[styles.dayNumber, selected ? styles.dayTextSelected : null]}>
                    {day.getDate()}
                  </Text>
                  <Text style={[styles.dayCount, selected ? styles.dayTextSelected : null]}>
                    {counts.days[dateKey] ?? 0}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.filterRow}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: view.filter.kind === 'unscheduled' }}
          onPress={() => setView((prev) => ({ ...prev, filter: { kind: 'unscheduled' } }))}
          style={({ pressed }) => [
            styles.unscheduled,
            view.filter.kind === 'unscheduled' ? styles.unscheduledSelected : null,
            pressed ? styles.pressed : null,
          ]}
        >
          <Text
            style={[
              styles.unscheduledLabel,
              view.filter.kind === 'unscheduled' ? styles.unscheduledLabelSelected : null,
            ]}
          >
            日程未定
          </Text>
          <Text
            style={[
              styles.dayCount,
              view.filter.kind === 'unscheduled' ? styles.unscheduledLabelSelected : null,
            ]}
          >
            {counts.unscheduled}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: view.showRecurring }}
          accessibilityLabel="繰り返しを表示"
          onPress={() => setView((prev) => ({ ...prev, showRecurring: !prev.showRecurring }))}
          style={({ pressed }) => [styles.toggle, pressed ? styles.pressed : null]}
        >
          <View style={[styles.toggleTrack, view.showRecurring ? styles.toggleTrackOn : null]}>
            <View style={[styles.toggleKnob, view.showRecurring ? styles.toggleKnobOn : null]} />
          </View>
          <Text style={styles.toggleLabel}>繰り返しを表示</Text>
        </Pressable>
      </View>

      {board.hiddenRecurringCount > 0 && (
        <Text style={styles.hiddenNote}>
          繰り返しクエスト {board.hiddenRecurringCount}件を非表示中です。
        </Text>
      )}

      <View style={styles.boardHead}>
        <View style={styles.boardCount}>
          <Text style={styles.boardCountValue}>{board.tasks.length}</Text>
          <Text style={styles.boardCountUnit}>件のクエスト</Text>
        </View>
        <Badge label="出撃可能" tone="primary" />
      </View>

      {board.tasks.length === 0 ? (
        <EmptyState message={emptyMessage} />
      ) : (
        <View style={styles.questList}>
          {board.tasks.map((task) => {
            const dateKey = taskScheduledDateKey(task);
            const isToday = dateKey === todayKey;
            const overdue = dateKey !== undefined && dateKey < todayKey;
            return (
              <QuestCard
                key={task.id}
                title={task.title}
                category={task.category}
                categoryColor={categoryColor(task.category)}
                schedule={taskScheduleLabel(task)}
                time={taskTimeLabel(task)}
                estimatedMinutes={task.estimatedMinutes}
                timerMode={task.timerMode}
                description={task.description}
                badges={[
                  ...(isToday ? [{ label: '今日', tone: 'primary' as const }] : []),
                  ...(overdue ? [{ label: '期限超過', tone: 'warning' as const }] : []),
                  ...(isRecurringQuest(task)
                    ? [{ label: '繰り返し', tone: 'accent' as const }]
                    : []),
                ]}
                onPress={() => onEditTask(task)}
                onStart={() => onStartTask(task)}
              />
            );
          })}
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  weekToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  weekToolbarLarge: {
    alignItems: 'flex-start',
  },
  weekRange: {
    flex: 1,
    minWidth: 120,
    textAlign: 'right',
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  weekRangeLarge: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: '100%',
    textAlign: 'left',
  },
  dayStrip: {
    gap: 4,
  },
  dayStripRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dayStripRowLarge: {
    flexWrap: 'wrap',
  },
  dayChip: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 6,
    gap: 1,
  },
  dayChipLarge: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: '28%',
    minWidth: 88,
  },
  dayChipSelected: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDeep,
  },
  dayChipToday: {
    borderColor: colors.accent,
  },
  dayWeekday: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  dayNumber: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  dayCount: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  dayTextSelected: {
    color: colors.onPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  unscheduled: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  unscheduledSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  unscheduledLabel: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  unscheduledLabelSelected: {
    color: colors.primaryDark,
  },
  toggle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    minWidth: 44,
    minHeight: 44,
    paddingVertical: 4,
  },
  toggleTrack: {
    width: 34,
    height: 20,
    flexShrink: 0,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleTrackOn: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  toggleKnob: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.white,
  },
  toggleKnobOn: {
    alignSelf: 'flex-end',
  },
  toggleLabel: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  hiddenNote: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    backgroundColor: colors.primaryPale,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  boardHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  boardCount: {
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: 3,
    backgroundColor: colors.primaryPale,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  boardCountValue: {
    color: colors.primaryDark,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  boardCountUnit: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  questList: {
    gap: spacing.sm,
  },
  pressed: {
    opacity: 0.78,
  },
});
