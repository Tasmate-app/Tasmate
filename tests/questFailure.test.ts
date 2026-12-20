import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '@tasmate/types';
import {
  buildTaskNotificationCandidates,
  createAppStore,
  createDefaultNotificationSettings,
  initialAppState,
  normalizeAppState,
  summarizeWeek,
  toAppStateSnapshot,
} from '../packages/core/src/index';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-fail',
    title: '失敗テスト',
    description: '',
    category: '勉強',
    estimatedMinutes: 25,
    scheduledDate: '2026-11-13',
    status: 'planned',
    createdAt: '2026-11-13T00:00:00.000Z',
    updatedAt: '2026-11-13T00:00:00.000Z',
    ...overrides,
  };
}

function createStore(...tasks: Task[]) {
  return createAppStore({
    initialState: {
      ...initialAppState(),
      tasks,
      activeSession: null,
    },
  });
}

describe('クエストの失敗', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-13T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('予定クエストを失敗にでき、報酬や履歴は増えない', () => {
    const store = createStore(makeTask());
    const before = store.getState();
    vi.advanceTimersByTime(5 * 60 * 1000);

    store.getState().failQuest('task-fail');

    const after = store.getState();
    expect(after.tasks[0].status).toBe('failed');
    expect(after.tasks[0].updatedAt).not.toBe(before.tasks[0].updatedAt);
    expect(after.rewards).toEqual(before.rewards);
    expect(after.sessionHistory).toEqual(before.sessionHistory);
    expect(after.taskRewards).toEqual(before.taskRewards);
    expect(after.itemHistory).toEqual(before.itemHistory);
    expect(after.interruptedQuests).toEqual([]);
  });

  it('中断中クエストを失敗にすると中断一覧から消え、確定済み報酬と履歴を保持する', () => {
    const store = createStore(makeTask());
    store.getState().startSession('task-fail', 'd-hills', ['c-hinata']);
    vi.advanceTimersByTime(6 * 60 * 1000);
    store.getState().interruptSession();
    const before = store.getState();
    expect(before.interruptedQuests).toHaveLength(1);
    expect(before.rewards.length).toBeGreaterThan(0);
    expect(before.sessionHistory).toHaveLength(1);

    store.getState().failQuest('task-fail');

    const after = store.getState();
    expect(after.tasks[0].status).toBe('failed');
    expect(after.tasks[0].dropsSettledAt).toBe(before.tasks[0].dropsSettledAt);
    expect(after.interruptedQuests).toHaveLength(0);
    expect(after.rewards).toEqual(before.rewards);
    expect(after.sessionHistory).toEqual(before.sessionHistory);
    expect(after.taskRewards).toEqual(before.taskRewards);
    expect(after.appliedRewardSessionIds).toEqual(before.appliedRewardSessionIds);
    expect(after.activeSession).toBeNull();

    // 再開・破棄・再出撃はできない
    store.getState().resumeInterruptedQuest(before.interruptedQuests[0].id);
    store.getState().discardInterruptedQuest(before.interruptedQuests[0].id);
    store.getState().startSession('task-fail', 'd-hills', ['c-hinata']);
    expect(store.getState().activeSession).toBeNull();
    expect(store.getState().tasks[0].status).toBe('failed');
  });

  it('失敗したクエストは状態を予定に戻せず、内容の編集はできる', () => {
    const store = createStore(makeTask());
    store.getState().failQuest('task-fail');

    expect(store.getState().updateTask('task-fail', { status: 'planned' })).toBe(false);
    expect(store.getState().tasks[0].status).toBe('failed');

    expect(store.getState().updateTask('task-fail', { title: '修正後のタイトル' })).toBe(true);
    expect(store.getState().tasks[0]).toMatchObject({
      status: 'failed',
      title: '修正後のタイトル',
    });
  });

  it('進行中・完了済み・アーカイブ済み・存在しないクエストは失敗にできない', () => {
    const activeStore = createStore(makeTask());
    activeStore.getState().startSession('task-fail', 'd-hills', ['c-hinata']);
    activeStore.getState().failQuest('task-fail');
    expect(activeStore.getState().tasks[0].status).toBe('active');
    expect(activeStore.getState().activeSession).not.toBeNull();

    activeStore.getState().finishSession();
    activeStore.getState().failQuest('task-fail');
    expect(activeStore.getState().tasks[0].status).toBe('completed');

    const archivedStore = createStore(makeTask());
    expect(archivedStore.getState().deleteTask('task-fail')).toBe(true);
    archivedStore.getState().failQuest('task-fail');
    expect(archivedStore.getState().tasks[0].status).toBe('planned');
    expect(archivedStore.getState().tasks[0].archivedAt).toBeDefined();

    const emptyStore = createStore();
    expect(() => emptyStore.getState().failQuest('missing')).not.toThrow();
    expect(emptyStore.getState().tasks).toEqual([]);
  });

  it('失敗状態は保存・復元で維持される', () => {
    const store = createStore(makeTask());
    store.getState().failQuest('task-fail');

    const normalized = normalizeAppState(
      toAppStateSnapshot(store.getState()),
      new Date('2026-11-14T00:00:00.000Z'),
    );

    expect(normalized.tasks[0].status).toBe('failed');
  });

  it('失敗したクエストの削除を取り消しても失敗のまま復元される', () => {
    const store = createStore(makeTask());
    store.getState().failQuest('task-fail');
    expect(store.getState().deleteTask('task-fail')).toBe(true);

    store.getState().undoLastDeletion();

    const restored = store.getState().tasks[0];
    expect(restored.archivedAt).toBeUndefined();
    expect(restored.status).toBe('failed');
  });

  it('週次集計では失敗したクエストを未完了として分母に残す', () => {
    const summary = summarizeWeek(
      [makeTask({ status: 'failed' })],
      '2026-11-09',
    );

    expect(summary.eligibleTaskCount).toBe(1);
    expect(summary.eligibleCompletedTaskCount).toBe(0);
    expect(summary.completionRate).toBe(0);
  });

  it('失敗したクエストは通知対象にならない', () => {
    const candidates = buildTaskNotificationCandidates(
      [makeTask({ status: 'failed', startTime: '09:00' })],
      createDefaultNotificationSettings(),
      new Date(2026, 10, 13, 8, 0),
    );

    expect(candidates).toEqual([]);
  });

  it('繰り返しルールを更新・削除しても失敗した予定は上書き・アーカイブされない', () => {
    const store = createStore();
    const ruleId = store.getState().createRecurrenceRule({
      title: '週次テスト',
      description: '',
      category: '勉強',
      estimatedMinutes: 25,
      daysOfWeek: [5],
      effectiveFrom: '2026-11-09',
    });
    const occurrence = store
      .getState()
      .tasks.find(
        (task) => task.recurrenceId === ruleId && task.scheduledDate === '2026-11-13',
      );
    expect(occurrence).toBeDefined();

    store.getState().failQuest(occurrence?.id ?? '');

    store.getState().updateRecurrenceRule(ruleId, {
      title: '変更後のタイトル',
      daysOfWeek: [4],
    });
    const afterUpdate = store
      .getState()
      .tasks.find((task) => task.id === occurrence?.id);
    expect(afterUpdate).toMatchObject({
      status: 'failed',
      title: '週次テスト',
    });
    expect(afterUpdate?.archivedAt).toBeUndefined();

    store.getState().deleteRecurrenceRule(ruleId);
    const afterDelete = store
      .getState()
      .tasks.find((task) => task.id === occurrence?.id);
    expect(afterDelete?.archivedAt).toBeUndefined();
    expect(afterDelete?.status).toBe('failed');
  });
});
