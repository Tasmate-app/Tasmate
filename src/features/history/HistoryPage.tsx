import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  CategoryTimeTotal,
  HistoryGranularity,
  SubCategoryTimeTotal,
  Task,
} from '@tasmate/types';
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
  parseDateKey,
  toDateKey,
} from '@tasmate/core';
import { Card } from '../../components/ui/Card';
import { SelectInput } from '../../components/ui/Field';
import { useConfirm } from '../../hooks/useConfirm';
import { useTodayKey } from '../../hooks/useTodayKey';
import { useAppStore } from '../../stores/appStore';
import { HistoryBreakdownList, type HistoryBreakdownItem } from './HistoryBreakdownList';
import { HistoryEntryList } from './HistoryEntryList';
import { QuestDetailsModal } from './QuestDetailsModal';

interface GranularityOption {
  value: HistoryGranularity;
  label: string;
  count: number;
  rangeLabel: string;
}

const GRANULARITY_OPTIONS: GranularityOption[] = [
  { value: 'day', label: '日', count: 14, rangeLabel: '直近14日' },
  { value: 'week', label: '週', count: 8, rangeLabel: '直近8週' },
  { value: 'month', label: '月', count: 6, rangeLabel: '直近6か月' },
  { value: 'year', label: '年', count: 5, rangeLabel: '直近5年' },
];

function toCategoryItems(totals: readonly CategoryTimeTotal[]): HistoryBreakdownItem[] {
  return totals.map((item) => ({
    key: item.categoryId ?? item.categoryName,
    name: item.categoryName,
    seconds: item.seconds,
    ratio: item.ratio,
    archived: item.archived,
  }));
}

function toSubCategoryItems(totals: readonly SubCategoryTimeTotal[]): HistoryBreakdownItem[] {
  return totals.map((item) => ({
    key: item.subCategoryId ?? item.subCategoryName,
    name: item.subCategoryName,
    seconds: item.seconds,
    ratio: item.ratio,
    archived: item.archived,
  }));
}

/** 履歴（作業時間の集計・推移・セッション一覧） */
export function HistoryPage() {
  const sessionHistory = useAppStore((s) => s.sessionHistory);
  const tasks = useAppStore((s) => s.tasks);
  const categories = useAppStore((s) => s.categories);
  const subCategories = useAppStore((s) => s.subCategories);
  const deleteSession = useAppStore((s) => s.deleteSession);
  const { confirm, confirmDialog } = useConfirm();

  const [granularity, setGranularity] = useState<HistoryGranularity>('day');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [subCategoryFilter, setSubCategoryFilter] = useState('');
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const todayKey = useTodayKey();

  const handleDeleteSession = async (sessionId: string, taskTitle: string) => {
    const ok = await confirm({
      title: '作業セッションを削除',
      message: `「${taskTitle}」の作業セッションを削除しますか？\n削除直後は「元に戻す」から復元できます。`,
      confirmLabel: '削除する',
      cancelLabel: 'キャンセル',
      tone: 'danger',
    });
    if (!ok) return;
    deleteSession(sessionId);
  };

  const entries = useMemo(
    () => buildHistoryEntries(sessionHistory, tasks, categories, subCategories),
    [sessionHistory, tasks, categories, subCategories],
  );
  const totals = useMemo(
    () => computeWorkTimeTotals(entries, parseDateKey(todayKey)),
    [entries, todayKey],
  );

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
  const dayCategoryItems = useMemo(
    () => toCategoryItems(dayBreakdown.categories),
    [dayBreakdown],
  );
  const daySubCategoryItems = useMemo(
    () => toSubCategoryItems(dayBreakdown.subCategories),
    [dayBreakdown],
  );
  const series = useMemo(
    () => buildTimeSeries(filteredEntries, granularity, todayKey, seriesOption.count),
    [filteredEntries, granularity, todayKey, seriesOption.count],
  );
  const maxSeriesSeconds = Math.max(1, ...series.map((point) => point.seconds));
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
  const categoryItems = useMemo(() => toCategoryItems(categoryTotals), [categoryTotals]);
  const subCategoryItems = useMemo(
    () => toSubCategoryItems(subCategoryTotals),
    [subCategoryTotals],
  );

  const editableTasksById = useMemo(() => {
    const map = new Map<string, Task>();
    for (const task of tasks) {
      if (
        task.archivedAt === undefined &&
        task.status === 'completed' &&
        !map.has(task.id)
      ) {
        map.set(task.id, task);
      }
    }
    return map;
  }, [tasks]);
  const categoryOptions = categories.filter(
    (category) => category.id === categoryFilter || category.archivedAt === undefined,
  );
  const subCategoryOptions = subCategories.filter(
    (sub) => sub.categoryId === categoryFilter,
  );
  const visibleEntries = filteredEntries.slice(0, 200);
  const editableTaskFor = (taskId: string): Task | undefined =>
    editableTasksById.get(taskId);

  return (
    <div className="game-screen">
      <div className="game-container">
        <div className="game-screen__head">
          <div>
            <h1 className="game-screen__title">履歴</h1>
            <p className="list-item__meta companion-lead">
              実際に作業した時間だけを集計します。一時停止中の時間は含みません。
            </p>
          </div>
          <Link to="/categories" className="btn btn--secondary">
            分類管理
          </Link>
        </div>

        <div className="stat-row history-summary">
          <div className="stat-pill">
            <span>今日</span>
            <strong>{formatWorkDuration(totals.today)}</strong>
          </div>
          <div className="stat-pill">
            <span>今週（月曜始まり）</span>
            <strong>{formatWorkDuration(totals.week)}</strong>
          </div>
          <div className="stat-pill">
            <span>今月</span>
            <strong>{formatWorkDuration(totals.month)}</strong>
          </div>
          <div className="stat-pill">
            <span>累計</span>
            <strong>{formatWorkDuration(totals.total)}</strong>
          </div>
        </div>

        <div className="page-grid page-grid--two">
          <Card title="作業時間の推移">
            <div className="history-toolbar">
              <div className="segmented" role="group" aria-label="集計単位">
                {GRANULARITY_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`segmented__button${granularity === option.value ? ' is-active' : ''}`}
                    aria-pressed={granularity === option.value}
                    onClick={() => setGranularity(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredEntries.length === 0 ? (
              <p className="list-item__meta">この条件の作業履歴はまだありません。</p>
            ) : (
              <div className="history-chart" role="img" aria-label="作業時間の推移グラフ">
                {series.map((point) => (
                  <div key={point.key} className="history-chart__column">
                    <div className="history-chart__track">
                      <div
                        className={`history-chart__bar${point.seconds === 0 ? ' is-empty' : ''}`}
                        style={{ height: `${Math.max(2, (point.seconds / maxSeriesSeconds) * 100)}%` }}
                        title={`${point.label}：${formatWorkDuration(point.seconds)}`}
                      />
                    </div>
                    <span className="history-chart__label">{point.label}</span>
                    <span className="history-chart__value">
                      {formatWorkDuration(point.seconds)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title={`期間のカテゴリー別（${seriesOption.rangeLabel}）`}>
            <div className="history-filter">
              <label htmlFor="history-category-filter">カテゴリー</label>
              <SelectInput
                id="history-category-filter"
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setSubCategoryFilter('');
                }}
              >
                <option value="">すべて</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                    {category.archivedAt !== undefined ? '（削除済み）' : ''}
                  </option>
                ))}
              </SelectInput>
            </div>
            <HistoryBreakdownList
              items={categoryItems}
              emptyMessage="集計できる作業時間がありません。"
            />
          </Card>
        </div>

        <Card title="日別の内訳">
          <div className="history-day-picker" role="group" aria-label="日付を選択">
            {dayKeys.map((key) => {
              const selected = key === activeDateKey;
              const isToday = key === todayKey;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  className={`history-day${selected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                  onClick={() => setSelectedDateKey(key)}
                >
                  {formatShortDateLabel(key)}
                  {isToday && <span className="history-day__today">今日</span>}
                </button>
              );
            })}
          </div>
          <div className="history-day-summary">
            <strong>{formatDateLabel(activeDateKey)}</strong>
            <span>合計 {formatWorkDuration(dayBreakdown.totalSeconds)}</span>
          </div>
          {dayBreakdown.entries.length === 0 ? (
            <p className="list-item__meta">この日の作業履歴はありません。</p>
          ) : (
            <>
              <div className="history-day-grid">
                <div>
                  <h3>この日のカテゴリー別</h3>
                  <HistoryBreakdownList
                    items={dayCategoryItems}
                    emptyMessage="集計できる作業時間がありません。"
                  />
                </div>
                <div>
                  <h3>この日のサブカテゴリー別</h3>
                  <HistoryBreakdownList
                    items={daySubCategoryItems}
                    emptyMessage="集計できる作業時間がありません。"
                  />
                </div>
              </div>
              <h3>この日の作業セッション（{dayBreakdown.entries.length}件）</h3>
              <HistoryEntryList
                entries={dayBreakdown.entries}
                emptyMessage="この日の作業履歴はありません。"
              />
            </>
          )}
        </Card>

        <div className="page-grid page-grid--two">
          <Card title={`期間のサブカテゴリー別（${seriesOption.rangeLabel}）`}>
            <div className="history-filter">
              <label htmlFor="history-subcategory-filter">サブカテゴリー</label>
              <SelectInput
                id="history-subcategory-filter"
                value={subCategoryFilter}
                onChange={(event) => setSubCategoryFilter(event.target.value)}
                disabled={categoryFilter === ''}
              >
                <option value="">すべて</option>
                <option value="__none__">未分類</option>
                {subCategoryOptions.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                    {sub.archivedAt !== undefined ? '（削除済み）' : ''}
                  </option>
                ))}
              </SelectInput>
            </div>
            {categoryFilter === '' && (
              <p className="list-item__meta">
                カテゴリーを選ぶとサブカテゴリーで絞り込めます。
              </p>
            )}
            <HistoryBreakdownList
              items={subCategoryItems}
              emptyMessage="集計できる作業時間がありません。"
            />
          </Card>

          <Card title={`作業セッション（全${filteredEntries.length}件）`}>
            <HistoryEntryList
              entries={visibleEntries}
              emptyMessage="この条件の作業履歴はまだありません。"
              onDelete={handleDeleteSession}
              canEdit={(entry) => editableTaskFor(entry.taskId) !== undefined}
              onEdit={(entry) => setEditingTask(editableTaskFor(entry.taskId))}
            />
            {filteredEntries.length > visibleEntries.length && (
              <p className="list-item__meta">
                最新{visibleEntries.length}件を表示しています（全{filteredEntries.length}件）。
              </p>
            )}
          </Card>
        </div>
      </div>
      <QuestDetailsModal
        open={editingTask !== undefined}
        task={editingTask}
        onClose={() => setEditingTask(undefined)}
      />
      {confirmDialog}
    </div>
  );
}
