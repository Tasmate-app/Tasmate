import type { Task } from '@tasmate/types';
import { taskScheduledDateKey } from './weekly';

/** クエストボードで選択中の表示範囲 */
export type QuestBoardFilter =
  | { kind: 'day'; dateKey: string }
  | { kind: 'unscheduled' };

export interface QuestBoardOptions {
  /** 今日の日付キー。今日のタブでは期限超過も含める */
  todayKey: string;
  /** 繰り返しクエストを表示するか */
  showRecurring: boolean;
}

export interface QuestBoardResult {
  /** 表示対象のクエスト（予定日・開始時刻順） */
  tasks: Task[];
  /** 現在のタブで非表示にしている繰り返しクエスト数 */
  hiddenRecurringCount: number;
}

/** 繰り返しルールから生成された予定か（ルーティンを含む） */
export function isRecurringQuest(task: Pick<Task, 'recurrenceId'>): boolean {
  return task.recurrenceId !== undefined;
}

function isPlannedQuest(task: Task): boolean {
  return task.status === 'planned' && task.archivedAt === undefined;
}

function matchesFilter(
  task: Task,
  filter: QuestBoardFilter,
  todayKey: string,
): boolean {
  const dateKey = taskScheduledDateKey(task);
  if (filter.kind === 'unscheduled') return dateKey === undefined;
  if (dateKey === undefined) return false;
  // 今日のタブでは、過去の未完了クエストも今日取り組める対象として含める
  if (filter.dateKey === todayKey) return dateKey <= todayKey;
  return dateKey === filter.dateKey;
}

function compareQuestBoardTasks(a: Task, b: Task): number {
  const dateA = taskScheduledDateKey(a) ?? '9999-99-99';
  const dateB = taskScheduledDateKey(b) ?? '9999-99-99';
  if (dateA !== dateB) return dateA < dateB ? -1 : 1;
  const timeA = a.startTime ?? '99:99';
  const timeB = b.startTime ?? '99:99';
  if (timeA !== timeB) return timeA < timeB ? -1 : 1;
  return a.title.localeCompare(b.title, 'ja');
}

/**
 * クエストボードに表示する予定を絞り込む。
 * 繰り返しの非表示は表示だけに影響し、予定データは変更しない。
 */
export function selectQuestBoardTasks(
  tasks: Task[],
  filter: QuestBoardFilter,
  options: QuestBoardOptions,
): QuestBoardResult {
  let hiddenRecurringCount = 0;
  const visible: Task[] = [];
  for (const task of tasks) {
    if (!isPlannedQuest(task)) continue;
    if (!matchesFilter(task, filter, options.todayKey)) continue;
    if (!options.showRecurring && isRecurringQuest(task)) {
      hiddenRecurringCount += 1;
      continue;
    }
    visible.push(task);
  }
  visible.sort(compareQuestBoardTasks);
  return { tasks: visible, hiddenRecurringCount };
}
