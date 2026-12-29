import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { HistoryEntry, HistoryGranularity, Task } from '@tasmate/types';
import {
  aggregateByCategory,
  aggregateBySubCategory,
  buildDailyBreakdown,
  buildHistoryEntries,
  buildTimeSeries,
  computeWorkTimeTotals,
  enumerateDateKeys,
  filterHistoryEntries,
  formatDateLabel,
  formatShortDateLabel,
  formatWorkDuration,
  getHistoryWindow,
  toDateKey,
} from '@tasmate/core';
import { useMobileAppStore } from '../stores/appStore';
import { QuestDetailsModal } from '../features/history/QuestDetailsModal';
import { useLargeText } from '../hooks/useLargeText';
import {
  Badge,
  ChipGroup,
  EmptyState,
  GameButton,
  Panel,
  ProgressBar,
  ScreenBackground,
  ScreenHeader,
  SegmentedControl,
  StatTile,
  screenContent,
} from '../ui';
import { colors, typography, radius, spacing } from '../theme/tokens';

interface GranularityOption {
  value: HistoryGranularity;
  label: string;
  count: number;
  rangeLabel: string;
}

const GRANULARITY_OPTIONS: GranularityOption[] = [
  { value: 'day', label: '日', count: 7, rangeLabel: '直近7日' },
  { value: 'week', label: '週', count: 8, rangeLabel: '直近8週' },
  { value: 'month', label: '月', count: 6, rangeLabel: '直近6か月' },
  { value: 'year', label: '年', count: 5, rangeLabel: '直近5年' },
];

function formatChartAxisLabel(label: string, granularity: HistoryGranularity): string {
  if (granularity === 'week') return label.replace(/週$/, '');
  if (granularity === 'year') return label.replace(/年$/, '');
  return label;
}

function formatEntryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function BreakdownRow({
  name,
  seconds,
  ratio,
  archived,
}: {
  name: string;
  seconds: number;
  ratio: number;
  archived: boolean;
}) {
  return (
    <View style={styles.breakdownRow}>
      <View style={styles.breakdownHead}>
        <Text style={styles.breakdownName}>
          {name}
          {archived ? '（削除済み）' : ''}
        </Text>
        <Text style={styles.breakdownValue}>{formatWorkDuration(seconds)}</Text>
      </View>
      <ProgressBar value={ratio * 100} height={8} color={colors.primary} />
      <Text style={styles.breakdownMeta}>全体の {Math.round(ratio * 100)}%</Text>
    </View>
  );
}

function SessionEntry({
  entry,
  onEdit,
  onDelete,
}: {
  entry: HistoryEntry;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const largeText = useLargeText();
  return (
    <View style={[styles.entry, largeText ? styles.entryStacked : null]}>
      <View style={[styles.entryBody, largeText ? styles.entryBodyStacked : null]}>
        <Text style={styles.entryTitle}>{entry.taskTitle}</Text>
        <Text style={styles.entryMeta}>
          {formatEntryDate(entry.startedAt)}・{entry.categoryName}
          {entry.subCategoryName !== null ? ` / ${entry.subCategoryName}` : ''}
        </Text>
        <Text style={styles.entryDuration}>{formatWorkDuration(entry.durationSeconds)}</Text>
      </View>
      <View style={[styles.entryActions, largeText ? styles.entryActionsStacked : null]}>
        <Badge
          label={entry.completed ? '完了' : '中断'}
          tone={entry.completed ? 'success' : 'warning'}
        />
        {onEdit !== undefined && (
          <GameButton
            label="編集"
            size="sm"
            variant="secondary"
            accessibilityLabel={`${entry.taskTitle}のクエスト情報を編集`}
            onPress={onEdit}
          />
        )}
        {onDelete !== undefined && (
          <GameButton
            label="削除"
            size="sm"
            variant="danger"
            accessibilityLabel={`${entry.taskTitle}の作業セッションを削除`}
            onPress={onDelete}
          />
        )}
      </View>
    </View>
  );
}

export function HistoryScreen() {
  const router = useRouter();
  const sessionHistory = useMobileAppStore((s) => s.sessionHistory);
  const tasks = useMobileAppStore((s) => s.tasks);
  const categories = useMobileAppStore((s) => s.categories);
  const subCategories = useMobileAppStore((s) => s.subCategories);
  const deleteSession = useMobileAppStore((s) => s.deleteSession);
  const largeText = useLargeText();

  const [granularity, setGranularity] = useState<HistoryGranularity>('day');
  const [selectedChartKey, setSelectedChartKey] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subCategoryFilter, setSubCategoryFilter] = useState('');
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [editingTask, setEditingTask] = useState<Task | undefined>();

  const handleDeleteSession = (sessionId: string, taskTitle: string) => {
    Alert.alert(
      '作業セッションを削除',
      `「${taskTitle}」の作業履歴を削除しますか？\n削除直後は「元に戻す」から復元できます。`,
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: '削除', style: 'destructive', onPress: () => deleteSession(sessionId) },
      ],
    );
  };

  const entries = useMemo(
    () => buildHistoryEntries(sessionHistory, tasks, categories, subCategories),
    [sessionHistory, tasks, categories, subCategories],
  );
  const totals = useMemo(() => computeWorkTimeTotals(entries), [entries]);

  const filteredEntries = useMemo(() => {
    const subCategoryId =
      subCategoryFilter === ''
        ? undefined
        : subCategoryFilter === '__none__'
          ? null
          : subCategoryFilter;
    return filterHistoryEntries(entries, {
      categoryId: categoryFilter === '' ? undefined : categoryFilter,
      subCategoryId,
    });
  }, [entries, categoryFilter, subCategoryFilter]);

  const seriesOption =
    GRANULARITY_OPTIONS.find((option) => option.value === granularity) ?? GRANULARITY_OPTIONS[0];
  const todayKey = toDateKey(new Date());
  const series = useMemo(
    () => buildTimeSeries(filteredEntries, granularity, todayKey, seriesOption.count),
    [filteredEntries, granularity, todayKey, seriesOption.count],
  );
  const maxSeriesSeconds = Math.max(1, ...series.map((point) => point.seconds));
  const selectedChartPoint =
    series.find((point) => point.key === selectedChartKey) ?? series[series.length - 1];
  const historyWindow = useMemo(
    () => getHistoryWindow(granularity, todayKey, seriesOption.count),
    [granularity, todayKey, seriesOption.count],
  );
  const rangeEntries = useMemo(
    () => filterHistoryEntries(filteredEntries, historyWindow),
    [filteredEntries, historyWindow],
  );
  const categoryTotals = useMemo(() => aggregateByCategory(rangeEntries), [rangeEntries]);
  const subCategoryTotals = useMemo(
    () => aggregateBySubCategory(rangeEntries),
    [rangeEntries],
  );
  const categoryOptions = categories.filter(
    (category) => category.id === categoryFilter || category.archivedAt === undefined,
  );
  const subCategoryOptions = subCategories.filter((sub) => sub.categoryId === categoryFilter);
  const visibleEntries = filteredEntries.slice(0, 100);
  const dayOption =
    GRANULARITY_OPTIONS.find((option) => option.value === 'day') ?? GRANULARITY_OPTIONS[0];
  const dayWindow = useMemo(
    () => getHistoryWindow('day', todayKey, dayOption.count),
    [todayKey, dayOption.count],
  );
  const dayKeys = useMemo(
    () => enumerateDateKeys(dayWindow.fromDateKey, dayWindow.toDateKey),
    [dayWindow],
  );
  const activeDateKey = dayKeys.includes(selectedDateKey)
    ? selectedDateKey
    : (dayKeys[dayKeys.length - 1] ?? todayKey);
  const dayBreakdown = useMemo(
    () => buildDailyBreakdown(filteredEntries, activeDateKey),
    [filteredEntries, activeDateKey],
  );
  const dayOptions = dayKeys.map((key) => ({
    value: key,
    label: formatShortDateLabel(key),
    meta: key === todayKey ? '今日' : undefined,
  }));
  const editableTaskFor = (taskId: string): Task | undefined =>
    tasks.find(
      (task) =>
        task.id === taskId &&
        task.archivedAt === undefined &&
        task.status === 'completed',
    );

  const chartColumns = series.map((point) => {
    const selected = point.key === selectedChartPoint?.key;
    return (
      <Pressable
        key={point.key}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${point.label} ${formatWorkDuration(point.seconds)}`}
        accessibilityHint="タップして期間の作業時間を表示"
        onPress={() => setSelectedChartKey(point.key)}
        style={({ pressed }) => [
          styles.chartColumn,
          largeText ? styles.chartColumnLarge : null,
          pressed ? styles.chartColumnPressed : null,
        ]}
      >
        <View style={styles.chartTrack}>
          <View
            style={[
              styles.chartBar,
              point.seconds === 0
                ? styles.chartBarEmpty
                : selected
                  ? styles.chartBarSelected
                  : null,
              {
                height: `${Math.max(2, (point.seconds / maxSeriesSeconds) * 100)}%`,
              },
            ]}
          />
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.chartLabel, selected ? styles.chartLabelSelected : null]}
        >
          {formatChartAxisLabel(point.label, granularity)}
        </Text>
      </Pressable>
    );
  });

  return (
    <ScreenBackground>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="履歴"
          subtitle="一時停止中は含みません。"
          right={
            <GameButton
              label="分類管理"
              size="sm"
              variant="secondary"
              onPress={() => router.push('/categories')}
            />
          }
        />

        <View style={styles.stats}>
          <StatTile
            label="今日"
            value={formatWorkDuration(totals.today)}
            glyph="◈"
            style={styles.statTile}
          />
          <StatTile
            label="今週"
            value={formatWorkDuration(totals.week)}
            glyph="▦"
            tone={colors.primaryDark}
            style={styles.statTile}
          />
          <StatTile
            label="今月"
            value={formatWorkDuration(totals.month)}
            glyph="✦"
            tone={colors.secondary}
            style={styles.statTile}
          />
          <StatTile
            label="累計"
            value={formatWorkDuration(totals.total)}
            glyph="∞"
            style={styles.statTile}
          />
        </View>

        <Panel title="作業時間の推移" eyebrow="TIMELINE" tone="primary">
          <SegmentedControl
            options={GRANULARITY_OPTIONS}
            value={granularity}
            onChange={(value) => {
              setGranularity(value as HistoryGranularity);
              setSelectedChartKey(null);
            }}
          />
          {selectedChartPoint !== undefined && (
            <View style={styles.chartReadout} accessibilityLiveRegion="polite">
              <Text style={styles.chartReadoutLabel}>{selectedChartPoint.label}</Text>
              <Text style={styles.chartReadoutValue}>
                {formatWorkDuration(selectedChartPoint.seconds)}
              </Text>
            </View>
          )}
          {largeText ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chartScroll}
            >
              {chartColumns}
            </ScrollView>
          ) : (
            <View style={styles.chart}>{chartColumns}</View>
          )}
          {filteredEntries.length === 0 && (
            <Text style={styles.emptyNote}>この条件の作業履歴はまだありません。</Text>
          )}
        </Panel>

        <Panel title="日別の内訳" eyebrow="DAILY BREAKDOWN" tone="primary">
          <ChipGroup
            options={dayOptions}
            selected={[activeDateKey]}
            onToggle={setSelectedDateKey}
            accessibilityLabel="日付を選択"
          />
          <View style={styles.daySummary}>
            <Text style={styles.daySummaryDate}>{formatDateLabel(activeDateKey)}</Text>
            <Text style={styles.daySummaryValue}>
              合計 {formatWorkDuration(dayBreakdown.totalSeconds)}
            </Text>
          </View>
          {dayBreakdown.entries.length === 0 ? (
            <EmptyState message="この日の作業履歴はありません。" />
          ) : (
            <>
              <Text style={styles.daySectionTitle}>この日のカテゴリー別</Text>
              <View style={styles.breakdown}>
                {dayBreakdown.categories.length === 0 ? (
                  <Text style={styles.emptyNote}>集計できる作業時間がありません。</Text>
                ) : (
                  dayBreakdown.categories.map((item) => (
                    <BreakdownRow
                      key={item.categoryId ?? item.categoryName}
                      name={item.categoryName}
                      seconds={item.seconds}
                      ratio={item.ratio}
                      archived={item.archived}
                    />
                  ))
                )}
              </View>
              <Text style={styles.daySectionTitle}>この日のサブカテゴリー別</Text>
              <View style={styles.breakdown}>
                {dayBreakdown.subCategories.length === 0 ? (
                  <Text style={styles.emptyNote}>集計できる作業時間がありません。</Text>
                ) : (
                  dayBreakdown.subCategories.map((item) => (
                    <BreakdownRow
                      key={item.subCategoryId ?? item.subCategoryName}
                      name={item.subCategoryName}
                      seconds={item.seconds}
                      ratio={item.ratio}
                      archived={item.archived}
                    />
                  ))
                )}
              </View>
              <Text style={styles.daySectionTitle}>
                この日の作業セッション（{dayBreakdown.entries.length}件）
              </Text>
              <View style={styles.entries}>
                {dayBreakdown.entries.map((entry) => (
                  <SessionEntry key={entry.sessionId} entry={entry} />
                ))}
              </View>
            </>
          )}
        </Panel>

        <Panel
          title={`期間のカテゴリー別（${seriesOption.rangeLabel}）`}
          eyebrow="CATEGORY BREAKDOWN"
        >
          <ChipGroup
            options={[
              { value: '', label: 'すべて' },
              ...categoryOptions.map((category) => ({
                value: category.id,
                label: `${category.name}${category.archivedAt !== undefined ? '（削除済み）' : ''}`,
              })),
            ]}
            selected={[categoryFilter]}
            onToggle={(value) => {
              setCategoryFilter(value);
              setSubCategoryFilter('');
            }}
            accessibilityLabel="カテゴリーで絞り込む"
          />
          <View style={styles.breakdown}>
            {categoryTotals.length === 0 ? (
              <Text style={styles.emptyNote}>集計できる作業時間がありません。</Text>
            ) : (
              categoryTotals.map((item) => (
                <BreakdownRow
                  key={item.categoryId ?? item.categoryName}
                  name={item.categoryName}
                  seconds={item.seconds}
                  ratio={item.ratio}
                  archived={item.archived}
                />
              ))
            )}
          </View>
        </Panel>

        <Panel
          title={`期間のサブカテゴリー別（${seriesOption.rangeLabel}）`}
          eyebrow="SUB CATEGORY BREAKDOWN"
          tone="secondary"
        >
          {categoryFilter === '' ? (
            <Text style={styles.emptyNote}>
              カテゴリーを選ぶとサブカテゴリーで絞り込めます。
            </Text>
          ) : (
            <ChipGroup
              options={[
                { value: '', label: 'すべて' },
                { value: '__none__', label: '未分類' },
                ...subCategoryOptions.map((sub) => ({
                  value: sub.id,
                  label: `${sub.name}${sub.archivedAt !== undefined ? '（削除済み）' : ''}`,
                })),
              ]}
              selected={[subCategoryFilter]}
              onToggle={setSubCategoryFilter}
              accessibilityLabel="サブカテゴリーで絞り込む"
            />
          )}
          <View style={styles.breakdown}>
            {subCategoryTotals.length === 0 ? (
              <Text style={styles.emptyNote}>集計できる作業時間がありません。</Text>
            ) : (
              subCategoryTotals.map((item) => (
                <BreakdownRow
                  key={item.subCategoryId ?? item.subCategoryName}
                  name={item.subCategoryName}
                  seconds={item.seconds}
                  ratio={item.ratio}
                  archived={item.archived}
                />
              ))
            )}
          </View>
        </Panel>

        <Panel title={`作業セッション（${filteredEntries.length}件）`} eyebrow="SESSIONS">
          {visibleEntries.length === 0 ? (
            <EmptyState message="この条件の作業履歴はまだありません。" />
          ) : (
            <View style={styles.entries}>
              {visibleEntries.map((entry) => (
                <SessionEntry
                  key={entry.sessionId}
                  entry={entry}
                  onEdit={
                    editableTaskFor(entry.taskId) !== undefined
                      ? () => setEditingTask(editableTaskFor(entry.taskId))
                      : undefined
                  }
                  onDelete={() => handleDeleteSession(entry.sessionId, entry.taskTitle)}
                />
              ))}
            </View>
          )}
          {filteredEntries.length > visibleEntries.length && (
            <Text style={styles.emptyNote}>
              最新{visibleEntries.length}件を表示しています（全{filteredEntries.length}件）。
            </Text>
          )}
        </Panel>
      </ScrollView>
      <QuestDetailsModal
        open={editingTask !== undefined}
        task={editingTask}
        onClose={() => setEditingTask(undefined)}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: screenContent,
  stats: {
    flexDirection: 'column',
    gap: spacing.sm,
  },
  statTile: {
    flexGrow: 0,
    flexBasis: 'auto',
  },
  chartReadout: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  chartReadoutLabel: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '800',
    includeFontPadding: false,
  },
  chartReadoutValue: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '900',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
  },
  chartScroll: {
    gap: 8,
    paddingBottom: spacing.xs,
  },
  chartColumn: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 3,
  },
  chartColumnLarge: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: 112,
  },
  chartColumnPressed: {
    opacity: 0.78,
  },
  chartTrack: {
    width: '100%',
    height: 104,
    justifyContent: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  chartBar: {
    width: '100%',
    minHeight: 3,
    borderTopLeftRadius: radius.sm,
    borderTopRightRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  chartBarEmpty: {
    backgroundColor: colors.border,
  },
  chartBarSelected: {
    backgroundColor: colors.primaryDark,
  },
  chartLabel: {
    width: '100%',
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '700',
    includeFontPadding: false,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  chartLabelSelected: {
    color: colors.primaryDark,
    fontWeight: '900',
  },
  breakdown: {
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  breakdownRow: {
    gap: 3,
  },
  breakdownHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  breakdownName: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  breakdownValue: {
    flexShrink: 0,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  breakdownMeta: {
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  daySummary: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  daySummaryDate: {
    flexShrink: 1,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  daySummaryValue: {
    flexShrink: 1,
    color: colors.primaryDark,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  daySectionTitle: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    marginTop: spacing.sm,
  },
  emptyNote: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 18,
  },
  entries: {
    gap: spacing.sm,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
  },
  entryStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  entryBody: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  entryBodyStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  entryActions: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  entryActionsStacked: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  entryTitle: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  entryMeta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  entryDuration: {
    color: colors.primaryDark,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
