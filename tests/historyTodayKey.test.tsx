// @vitest-environment jsdom
import { act, cleanup, render, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task, WorkSession } from '@tasmate/types';
import { formatShortDateLabel, initialAppState } from '@tasmate/core';
import { HistoryPage } from '../src/features/history/HistoryPage';
import { useTodayKey } from '../src/hooks/useTodayKey';
import { useAppStore } from '../src/stores/appStore';

const STARTED_AT = new Date(2026, 9, 21, 23, 45, 0);
const ENDED_AT = new Date(2026, 9, 21, 23, 55, 0);

function makeTask(): Task {
  return {
    id: 'task-midnight',
    title: '深夜の作業',
    description: '',
    category: '勉強',
    categoryId: 'cat-default-study',
    estimatedMinutes: 10,
    scheduledDate: '2026-10-21',
    status: 'completed',
    createdAt: '2026-10-21T00:00:00.000Z',
    updatedAt: '2026-10-21T00:00:00.000Z',
  };
}

function makeSession(): WorkSession {
  return {
    id: 'session-midnight',
    taskId: 'task-midnight',
    startedAt: STARTED_AT.toISOString(),
    endedAt: ENDED_AT.toISOString(),
    accumulatedSeconds: 0,
    state: 'idle',
    result: 'completed',
    destinationId: 'd-hills',
    assignedCharacterIds: [],
    taskTitleSnapshot: '深夜の作業',
    categoryIdSnapshot: 'cat-default-study',
    categoryNameSnapshot: '勉強',
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 21, 23, 59, 30));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useTodayKey', () => {
  it('無関係な再レンダーでは値を変えず、日付を跨いだときだけ更新する', () => {
    const { result, rerender } = renderHook(() => useTodayKey());
    expect(result.current).toBe('2026-10-21');

    rerender();
    expect(result.current).toBe('2026-10-21');

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toBe('2026-10-22');
  });
});

describe('HistoryPage の日跨ぎ', () => {
  it('日付を跨ぐと「今日」の表示と作業時間の集計が更新される', () => {
    useAppStore.setState({
      ...initialAppState(),
      lastDeletion: null,
      tasks: [makeTask()],
      sessionHistory: [makeSession()],
    });

    const { container } = render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );

    expect(container.querySelector('.history-summary .stat-pill')?.textContent).toContain('10分');
    expect(container.querySelector('.history-day.is-today')?.textContent).toContain(
      `${formatShortDateLabel('2026-10-21')}今日`,
    );

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(container.querySelector('.history-summary .stat-pill')?.textContent).not.toContain('10分');
    expect(container.querySelector('.history-day.is-today')?.textContent).toContain(
      `${formatShortDateLabel('2026-10-22')}今日`,
    );
  });
});
