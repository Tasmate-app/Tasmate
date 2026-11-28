// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  aggregateByCategory,
  buildHistoryEntries,
  initialAppState,
} from '@tasmate/core';
import { useAppStore } from '../src/stores/appStore';
import type { Task, WorkSession } from '../src/types/index';

function makeCompletedTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: '数学の問題集',
    description: '',
    category: '勉強',
    categoryId: 'cat-default-study',
    subCategoryId: 'sub-default-study-math',
    subCategoryName: '数学',
    estimatedMinutes: 25,
    scheduledDate: '2026-10-19',
    status: 'completed',
    createdAt: '2026-10-19T00:00:00.000Z',
    updatedAt: '2026-10-19T00:00:00.000Z',
    ...overrides,
  };
}

function makeSession(overrides: Partial<WorkSession> = {}): WorkSession {
  return {
    id: 'session-1',
    taskId: 'task-1',
    startedAt: '2026-10-19T10:00:00.000Z',
    endedAt: '2026-10-19T10:25:00.000Z',
    accumulatedSeconds: 0,
    state: 'idle',
    result: 'completed',
    destinationId: 'd-hills',
    assignedCharacterIds: ['c-hinata'],
    taskTitleSnapshot: '数学の問題集',
    categoryIdSnapshot: 'cat-default-study',
    categoryNameSnapshot: '勉強',
    subCategoryIdSnapshot: 'sub-default-study-math',
    subCategoryNameSnapshot: '数学',
    ...overrides,
  };
}

function resetStore(task: Task, session: WorkSession): void {
  window.localStorage.clear();
  useAppStore.setState({
    ...initialAppState(),
    tasks: [task],
    sessionHistory: [session],
  });
}

describe('完了クエストの詳細編集', () => {
  beforeEach(() => {
    resetStore(makeCompletedTask(), makeSession());
  });

  it('タイトルと分類の変更を過去の作業履歴へ反映する', () => {
    useAppStore.getState().updateTask('task-1', {
      title: '資料作成',
      description: '修正後の説明',
      category: '',
      categoryId: 'cat-default-work',
      subCategoryId: 'sub-default-work-programming',
      subject: undefined,
      subCategoryName: undefined,
    });

    const state = useAppStore.getState();
    const task = state.tasks.find((item) => item.id === 'task-1');
    expect(task).toMatchObject({
      title: '資料作成',
      category: '作業',
      categoryId: 'cat-default-work',
      subCategoryId: 'sub-default-work-programming',
      subCategoryName: 'プログラミング',
    });

    const session = state.sessionHistory.find((item) => item.id === 'session-1');
    expect(session).toMatchObject({
      taskTitleSnapshot: '資料作成',
      categoryIdSnapshot: 'cat-default-work',
      categoryNameSnapshot: '作業',
      subCategoryIdSnapshot: 'sub-default-work-programming',
      subCategoryNameSnapshot: 'プログラミング',
    });

    const entries = buildHistoryEntries(
      state.sessionHistory,
      state.tasks,
      state.categories,
      state.subCategories,
    );
    expect(entries[0]).toMatchObject({
      taskTitle: '資料作成',
      categoryName: '作業',
      subCategoryName: 'プログラミング',
    });
    expect(aggregateByCategory(entries)).toEqual([
      expect.objectContaining({
        categoryId: 'cat-default-work',
        categoryName: '作業',
        seconds: 1500,
      }),
    ]);
  });

  it('タイトルだけ変更した場合は既存の分類スナップショットを維持する', () => {
    resetStore(
      makeCompletedTask({ category: '新しい勉強', categoryId: 'cat-default-study' }),
      makeSession({ categoryNameSnapshot: '旧カテゴリー' }),
    );

    useAppStore.getState().updateTask('task-1', { title: '修正後のタイトル' });

    const session = useAppStore
      .getState()
      .sessionHistory.find((item) => item.id === 'session-1');
    expect(session?.taskTitleSnapshot).toBe('修正後のタイトル');
    expect(session?.categoryNameSnapshot).toBe('旧カテゴリー');
  });

  it('未完了クエストの更新では作業履歴を変更しない', () => {
    resetStore(makeCompletedTask({ status: 'planned' }), makeSession());

    useAppStore.getState().updateTask('task-1', {
      title: '予定の変更',
      category: '',
      categoryId: 'cat-default-work',
    });

    const session = useAppStore
      .getState()
      .sessionHistory.find((item) => item.id === 'session-1');
    expect(session?.taskTitleSnapshot).toBe('数学の問題集');
    expect(session?.categoryNameSnapshot).toBe('勉強');
  });
});
