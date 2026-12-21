import { describe, expect, it } from 'vitest';
import type { Task } from '../src/types/index';
import {
  isRecurringQuest,
  selectQuestBoardTasks,
  type QuestBoardFilter,
  type QuestBoardOptions,
} from '../src/domain/questBoard';

const TODAY = '2026-12-20';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: overrides.id ?? 'task-1',
    title: 'テスト',
    description: '',
    category: '勉強',
    estimatedMinutes: 25,
    scheduledDate: TODAY,
    status: 'planned',
    createdAt: '2026-12-19T00:00:00.000Z',
    updatedAt: '2026-12-19T00:00:00.000Z',
    ...overrides,
  };
}

function dayFilter(dateKey: string): QuestBoardFilter {
  return { kind: 'day', dateKey };
}

function options(overrides: Partial<QuestBoardOptions> = {}): QuestBoardOptions {
  return { todayKey: TODAY, showRecurring: true, ...overrides };
}

describe('クエストボードの絞り込み', () => {
  it('繰り返し予定かどうかを復帰IDで判定する', () => {
    expect(isRecurringQuest(makeTask())).toBe(false);
    expect(isRecurringQuest(makeTask({ recurrenceId: 'rule-1' }))).toBe(true);
  });

  it('今日のタブでは期限超過と今日の予定を含め、未来日と予定日なしは含めない', () => {
    const tasks = [
      makeTask({ id: 'overdue', scheduledDate: '2026-12-18' }),
      makeTask({ id: 'today', scheduledDate: TODAY }),
      makeTask({ id: 'future', scheduledDate: '2026-12-21' }),
      makeTask({ id: 'undated', scheduledDate: undefined }),
    ];
    const result = selectQuestBoardTasks(tasks, dayFilter(TODAY), options());
    expect(result.tasks.map((task) => task.id)).toEqual(['overdue', 'today']);
  });

  it('今日以外の日付タブでは、その日の予定だけを含める', () => {
    const tasks = [
      makeTask({ id: 'overdue', scheduledDate: '2026-12-18' }),
      makeTask({ id: 'target', scheduledDate: '2026-12-22' }),
      makeTask({ id: 'other', scheduledDate: '2026-12-23' }),
    ];
    const result = selectQuestBoardTasks(tasks, dayFilter('2026-12-22'), options());
    expect(result.tasks.map((task) => task.id)).toEqual(['target']);
  });

  it('旧データの scheduledAt しかない予定も予定日として扱う', () => {
    const task = makeTask({
      id: 'legacy',
      scheduledDate: undefined,
      scheduledAt: '2026-12-22T09:00:00.000Z',
    });
    const result = selectQuestBoardTasks([task], dayFilter('2026-12-22'), options());
    expect(result.tasks.map((item) => item.id)).toEqual(['legacy']);
  });

  it('日程未定タブには予定日のない予定だけを含める', () => {
    const tasks = [
      makeTask({ id: 'dated', scheduledDate: TODAY }),
      makeTask({ id: 'undated', scheduledDate: undefined }),
      makeTask({ id: 'completed-undated', scheduledDate: undefined, status: 'completed' }),
      makeTask({
        id: 'archived-undated',
        scheduledDate: undefined,
        archivedAt: '2026-12-19T00:00:00.000Z',
      }),
    ];
    const result = selectQuestBoardTasks(tasks, { kind: 'unscheduled' }, options());
    expect(result.tasks.map((task) => task.id)).toEqual(['undated']);
  });

  it('完了済み・アーカイブ済みの予定は表示しない', () => {
    const tasks = [
      makeTask({ id: 'planned' }),
      makeTask({ id: 'completed', status: 'completed' }),
      makeTask({ id: 'archived', archivedAt: '2026-12-19T00:00:00.000Z' }),
      makeTask({ id: 'interrupted', status: 'interrupted' }),
    ];
    const result = selectQuestBoardTasks(tasks, dayFilter(TODAY), options());
    expect(result.tasks.map((task) => task.id)).toEqual(['planned']);
  });

  it('繰り返しを非表示にすると対象から除外し、件数を数える', () => {
    const tasks = [
      makeTask({ id: 'single', scheduledDate: TODAY }),
      makeTask({ id: 'recurring', scheduledDate: TODAY, recurrenceId: 'rule-1' }),
      makeTask({
        id: 'routine',
        scheduledDate: TODAY,
        recurrenceId: 'rule-2',
        isRoutine: true,
      }),
      makeTask({
        id: 'other-day-recurring',
        scheduledDate: '2026-12-21',
        recurrenceId: 'rule-1',
      }),
    ];
    const result = selectQuestBoardTasks(
      tasks,
      dayFilter(TODAY),
      options({ showRecurring: false }),
    );
    expect(result.tasks.map((task) => task.id)).toEqual(['single']);
    expect(result.hiddenRecurringCount).toBe(2);
  });

  it('繰り返しを表示する場合は通常の予定と同じように並べる', () => {
    const tasks = [
      makeTask({ id: 'single', scheduledDate: TODAY }),
      makeTask({
        id: 'recurring',
        title: '朝の習慣',
        scheduledDate: TODAY,
        startTime: '07:00',
        recurrenceId: 'rule-1',
      }),
    ];
    const result = selectQuestBoardTasks(tasks, dayFilter(TODAY), options());
    expect(result.tasks.map((task) => task.id)).toEqual(['recurring', 'single']);
    expect(result.hiddenRecurringCount).toBe(0);
  });

  it('予定日・開始時刻の順に並べ、時刻未設定は同じ日付の末尾に置く', () => {
    const tasks = [
      makeTask({ id: 'no-time', title: 'C', startTime: undefined }),
      makeTask({ id: 'late', title: 'B', startTime: '18:00' }),
      makeTask({ id: 'early-b', title: 'B', startTime: '09:00' }),
      makeTask({ id: 'early-a', title: 'A', startTime: '09:00' }),
      makeTask({ id: 'overdue', title: 'Z', scheduledDate: '2026-12-18', startTime: '23:00' }),
    ];
    const result = selectQuestBoardTasks(tasks, dayFilter(TODAY), options());
    expect(result.tasks.map((task) => task.id)).toEqual([
      'overdue',
      'early-a',
      'early-b',
      'late',
      'no-time',
    ]);
  });

  it('入力の配列を変更しない', () => {
    const tasks = [
      makeTask({ id: 'b', startTime: '10:00' }),
      makeTask({ id: 'a', startTime: '09:00' }),
    ];
    const before = tasks.map((task) => task.id);
    selectQuestBoardTasks(tasks, dayFilter(TODAY), options());
    expect(tasks.map((task) => task.id)).toEqual(before);
  });
});
