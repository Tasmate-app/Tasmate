// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { initialAppState, normalizeAppState, type AppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';
import type { RecurrenceRule, Task, WorkSession } from '../src/types/index';

function resetStore(): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState() });
}

const stopwatchInput = {
  title: ' 数学の問題集 ',
  description: '応用問題',
  category: '',
};

describe('ストップウォッチ即時タスク', () => {
  beforeEach(resetStore);

  it('タスクを作成し、その場で計測を開始する', () => {
    const sessionId = useAppStore
      .getState()
      .startStopwatchTask(stopwatchInput, 'd-hills', ['c-hinata']);

    const state = useAppStore.getState();
    expect(sessionId).not.toBeNull();
    expect(state.activeSession?.id).toBe(sessionId);
    expect(state.activeSession?.timerMode).toBe('stopwatch');
    expect(state.activeSession?.taskId).toBe(state.tasks[0].id);
    expect(state.tasks[0]).toMatchObject({
      title: '数学の問題集',
      description: '応用問題',
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      status: 'active',
    });
    expect(state.tasks[0].scheduledDate).toBeUndefined();
    expect(state.tasks[0].startTime).toBeUndefined();
  });

  it('進行中の作業がある場合は新しい計測を開始しない', () => {
    const firstSessionId = useAppStore
      .getState()
      .startStopwatchTask(stopwatchInput, 'd-hills', ['c-hinata']);

    const secondSessionId = useAppStore
      .getState()
      .startStopwatchTask({ ...stopwatchInput, title: '別の作業' }, 'd-hills', ['c-hinata']);

    const state = useAppStore.getState();
    expect(secondSessionId).toBeNull();
    expect(state.tasks).toHaveLength(1);
    expect(state.activeSession?.id).toBe(firstSessionId);
  });

  it('キャラクター未選択ではタスクを作成しない', () => {
    const sessionId = useAppStore
      .getState()
      .startStopwatchTask(stopwatchInput, 'd-hills', []);

    const state = useAppStore.getState();
    expect(sessionId).toBeNull();
    expect(state.tasks).toHaveLength(0);
    expect(state.activeSession).toBeNull();
  });

  it('終了時にストップウォッチとして履歴へ記録する', () => {
    useAppStore.getState().startStopwatchTask(stopwatchInput, 'd-hills', ['c-hinata']);

    const rewardId = useAppStore.getState().finishSession();

    const state = useAppStore.getState();
    expect(rewardId).not.toBeNull();
    expect(state.activeSession).toBeNull();
    expect(state.sessionHistory[0].timerMode).toBe('stopwatch');
    expect(state.tasks[0].status).toBe('completed');
  });
});

function makeLegacyState(tasks: Task[], sessionHistory: WorkSession[]): AppState {
  return {
    version: 1,
    tasks,
    sessionHistory,
    inventory: { currency: 0, materials: {} },
    characters: [],
    facilities: [],
    rewards: [],
    appliedRewardSessionIds: [],
  } as unknown as AppState;
}

const legacyTask = {
  id: 'task-stopwatch',
  title: '即時タスク',
  description: '',
  category: '勉強',
  estimatedMinutes: 30,
  timerMode: 'stopwatch',
  status: 'completed',
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
} as Task;

const legacySession = {
  id: 'session-stopwatch',
  taskId: legacyTask.id,
  startedAt: '2026-10-01T00:00:00.000Z',
  firstStartedAt: '2026-10-01T00:00:00.000Z',
  accumulatedSeconds: 120,
  state: 'idle',
  result: 'completed',
  endedAt: '2026-10-01T00:02:00.000Z',
  destinationId: 'd-hills',
  assignedCharacterIds: ['c-hinata'],
  taskTitleSnapshot: legacyTask.title,
} as WorkSession;

const legacyRule = {
  id: 'rule-stopwatch',
  title: '毎日の復習',
  description: '',
  category: '勉強',
  estimatedMinutes: 30,
  timerMode: 'stopwatch',
  frequency: 'weekly',
  daysOfWeek: [1],
  effectiveFrom: '2026-11-02',
  isActive: true,
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
} as RecurrenceRule;

describe('ストップウォッチ形式の予定', () => {
  beforeEach(resetStore);

  it('予定日時を保持してストップウォッチ予定を作成する', () => {
    const taskId = useAppStore.getState().createTask({
      title: '英語の復習',
      description: '',
      category: '',
      estimatedMinutes: 30,
      timerMode: 'stopwatch',
      scheduledDate: '2026-11-20',
      startTime: '18:00',
      endTime: '19:00',
    });

    const task = useAppStore.getState().tasks.find((item) => item.id === taskId);
    expect(task).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
      endTime: '19:00',
    });
    expect(task?.scheduledAt).toBeDefined();
  });
});

describe('ストップウォッチ形式の予定の終了時刻省略', () => {
  beforeEach(resetStore);

  it('開始時刻のみで予定を作成できる', () => {
    const taskId = useAppStore.getState().createTask({
      title: '英語の復習',
      description: '',
      category: '',
      timerMode: 'stopwatch',
      scheduledDate: '2026-11-20',
      startTime: '18:00',
    });

    expect(taskId).not.toBe('');
    const task = useAppStore.getState().tasks.find((item) => item.id === taskId);
    expect(task).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
    });
    expect(task?.endTime).toBeUndefined();
    expect(task?.scheduledAt).toBeDefined();
  });

  it('見積タイマーでは開始時刻のみの予定を作成しない', () => {
    const taskId = useAppStore.getState().createTask({
      title: '英語の復習',
      description: '',
      category: '',
      estimatedMinutes: 25,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
    });

    expect(taskId).toBe('');
    expect(useAppStore.getState().tasks).toHaveLength(0);
  });

  it('繰り返しルールも開始時刻のみで作成できる', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '毎日の英語',
      description: '',
      category: '',
      estimatedMinutes: 0,
      timerMode: 'stopwatch',
      daysOfWeek: [1],
      startTime: '19:00',
      effectiveFrom: '2027-01-04',
    });

    expect(ruleId).not.toBe('');
    const state = useAppStore.getState();
    const rule = state.recurrenceRules.find((item) => item.id === ruleId);
    expect(rule).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      startTime: '19:00',
    });
    expect(rule?.endTime).toBeUndefined();
    const occurrence = state.tasks.find((task) => task.recurrenceId === ruleId);
    expect(occurrence).toMatchObject({
      timerMode: 'stopwatch',
      scheduledDate: '2027-01-04',
      startTime: '19:00',
    });
    expect(occurrence?.endTime).toBeUndefined();
  });
});

describe('ストップウォッチ形式の繰り返し予定', () => {
  beforeEach(resetStore);

  it('繰り返しルールと生成予定へ計測方式を引き継ぐ', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '毎日の英語',
      description: '',
      category: '',
      estimatedMinutes: 30,
      timerMode: 'stopwatch',
      daysOfWeek: [1],
      startTime: '19:00',
      endTime: '19:30',
      effectiveFrom: '2027-01-04',
    });

    const state = useAppStore.getState();
    const rule = state.recurrenceRules.find((item) => item.id === ruleId);
    expect(rule).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      startTime: '19:00',
      endTime: '19:30',
    });

    const occurrence = state.tasks.find((task) => task.recurrenceId === ruleId);
    expect(occurrence).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2027-01-04',
      startTime: '19:00',
      endTime: '19:30',
    });
  });

  it('ルールの計測方式変更を今後の予定へ反映する', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '毎日の英語',
      description: '',
      category: '',
      estimatedMinutes: 25,
      daysOfWeek: [1],
      effectiveFrom: '2027-01-04',
    });

    useAppStore.getState().updateRecurrenceRule(ruleId, {
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
    });

    let occurrence = useAppStore
      .getState()
      .tasks.find((task) => task.recurrenceId === ruleId);
    expect(occurrence).toMatchObject({ timerMode: 'stopwatch', estimatedMinutes: 0 });

    useAppStore.getState().updateRecurrenceRule(ruleId, {
      timerMode: undefined,
      estimatedMinutes: 25,
    });

    occurrence = useAppStore.getState().tasks.find((task) => task.recurrenceId === ruleId);
    expect(occurrence).toMatchObject({ timerMode: undefined, estimatedMinutes: 25 });
  });
});

describe('ストップウォッチの保存データ正規化', () => {
  it('ストップウォッチタスクの予定時間を 0 にそろえる', () => {
    const normalized = normalizeAppState(
      makeLegacyState([legacyTask], [legacySession]),
      new Date(2026, 9, 23, 12),
    );

    expect(normalized.tasks[0].timerMode).toBe('stopwatch');
    expect(normalized.tasks[0].estimatedMinutes).toBe(0);
  });

  it('予定日時付きストップウォッチタスクの予定日時を保持する', () => {
    const scheduledTask = {
      ...legacyTask,
      estimatedMinutes: 45,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
      endTime: '19:00',
    } as Task;
    const normalized = normalizeAppState(
      makeLegacyState([scheduledTask], [legacySession]),
      new Date(2026, 9, 23, 12),
    );

    expect(normalized.tasks[0]).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
      endTime: '19:00',
    });
  });

  it('計測方式を持たない旧データは見積タイマーとして扱う', () => {
    const estimateTask = { ...legacyTask, timerMode: undefined, estimatedMinutes: 25 } as Task;
    const estimateSession = { ...legacySession, timerMode: undefined } as WorkSession;

    const normalized = normalizeAppState(
      makeLegacyState([estimateTask], [estimateSession]),
      new Date(2026, 9, 23, 12),
    );

    expect(normalized.tasks[0].timerMode).toBeUndefined();
    expect(normalized.tasks[0].estimatedMinutes).toBe(25);
    expect(normalized.sessionHistory[0].timerMode).toBeUndefined();
  });

  it('ストップウォッチセッションの計測方式を保持する', () => {
    const session = { ...legacySession, timerMode: 'stopwatch' } as WorkSession;
    const normalized = normalizeAppState(
      makeLegacyState([legacyTask], [session]),
      new Date(2026, 9, 23, 12),
    );

    expect(normalized.sessionHistory[0].timerMode).toBe('stopwatch');
  });

  it('ストップウォッチの繰り返しルールは予定時間を 0 にそろえる', () => {
    const state = { ...makeLegacyState([], []), recurrenceRules: [legacyRule] };
    const normalized = normalizeAppState(state, new Date(2026, 9, 23, 12));

    expect(normalized.recurrenceRules[0]).toMatchObject({
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
    });
  });

  it('計測方式を持たない旧ルールは見積タイマーとして扱う', () => {
    const estimateRule = {
      ...legacyRule,
      timerMode: undefined,
      estimatedMinutes: 30,
    } as RecurrenceRule;
    const state = { ...makeLegacyState([], []), recurrenceRules: [estimateRule] };
    const normalized = normalizeAppState(state, new Date(2026, 9, 23, 12));

    expect(normalized.recurrenceRules[0].timerMode).toBeUndefined();
    expect(normalized.recurrenceRules[0].estimatedMinutes).toBe(30);
  });
});
