// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';
import type { Task } from '../src/types/index';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    title: '元のタイトル',
    description: '',
    category: '勉強',
    categoryId: 'cat-default-study',
    estimatedMinutes: 25,
    scheduledDate: '2026-11-20',
    startTime: '10:00',
    endTime: '11:00',
    status: 'planned',
    createdAt: '2026-11-20T00:00:00.000Z',
    updatedAt: '2026-11-20T00:00:00.000Z',
    ...overrides,
  };
}

function resetStore(task: Task = makeTask()): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState(), tasks: [task] });
}

describe('updateTask のスケジュール検証', () => {
  beforeEach(() => {
    resetStore();
  });

  it('不正な時刻範囲ではパッチ全体を拒否し false を返す', () => {
    const result = useAppStore.getState().updateTask('task-1', {
      title: '変更後のタイトル',
      startTime: '12:00',
      endTime: '11:00',
    });

    expect(result).toBe(false);
    expect(useAppStore.getState().tasks[0]).toMatchObject({
      title: '元のタイトル',
      scheduledDate: '2026-11-20',
      startTime: '10:00',
      endTime: '11:00',
      updatedAt: '2026-11-20T00:00:00.000Z',
    });
  });

  it('不正な時刻形式では title など他の変更も適用しない', () => {
    const result = useAppStore.getState().updateTask('task-1', {
      title: '変更後のタイトル',
      startTime: '25:00',
    });

    expect(result).toBe(false);
    expect(useAppStore.getState().tasks[0]).toMatchObject({
      title: '元のタイトル',
      startTime: '10:00',
      endTime: '11:00',
    });
  });

  it('正しい日時とタイトルの変更はまとめて反映し true を返す', () => {
    const result = useAppStore.getState().updateTask('task-1', {
      title: '変更後のタイトル',
      scheduledDate: '2026-11-21',
      startTime: '09:00',
      endTime: '10:30',
    });

    expect(result).toBe(true);
    const task = useAppStore.getState().tasks[0];
    expect(task).toMatchObject({
      title: '変更後のタイトル',
      scheduledDate: '2026-11-21',
      startTime: '09:00',
      endTime: '10:30',
    });
    expect(task.updatedAt).not.toBe('2026-11-20T00:00:00.000Z');
  });

  it('ストップウォッチでは終了時刻を省略した開始時刻の変更を反映する', () => {
    resetStore(makeTask({ timerMode: 'stopwatch', estimatedMinutes: 0 }));

    const result = useAppStore.getState().updateTask('task-1', {
      startTime: '09:00',
      endTime: undefined,
    });

    expect(result).toBe(true);
    const task = useAppStore.getState().tasks[0];
    expect(task).toMatchObject({
      timerMode: 'stopwatch',
      scheduledDate: '2026-11-20',
      startTime: '09:00',
    });
    expect(task?.endTime).toBeUndefined();
  });

  it('見積タイマーでは終了時刻を省略した開始時刻の変更を拒否する', () => {
    const result = useAppStore.getState().updateTask('task-1', {
      startTime: '09:00',
      endTime: undefined,
    });

    expect(result).toBe(false);
    expect(useAppStore.getState().tasks[0]).toMatchObject({
      startTime: '10:00',
      endTime: '11:00',
    });
  });

  it('存在しないタスクでは false を返し状態を変えない', () => {
    const before = useAppStore.getState().tasks;

    const result = useAppStore.getState().updateTask('missing-task', {
      title: '変更後のタイトル',
    });

    expect(result).toBe(false);
    expect(useAppStore.getState().tasks).toBe(before);
  });
});
