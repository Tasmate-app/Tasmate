// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '@tasmate/types';
import { ActiveSortie } from '../src/features/sortie/ActiveSortie';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function makeTask(): Task {
  return {
    id: 'task-timer',
    title: 'タイマーテスト',
    description: '',
    category: '勉強',
    categoryId: 'cat-default-study',
    estimatedMinutes: 25,
    scheduledDate: '2026-11-13',
    status: 'planned',
    createdAt: '2026-11-13T00:00:00.000Z',
    updatedAt: '2026-11-13T00:00:00.000Z',
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 13, 10, 0, 0));
  window.localStorage.clear();
  useAppStore.setState({
    ...initialAppState(),
    tasks: [makeTask()],
    activeSession: null,
    interruptedQuests: [],
    lastDeletion: null,
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('ActiveSortie のタイマー表示', () => {
  it('500ms 更新で経過時間を表示し、一時停止中は進まない', () => {
    useAppStore.getState().startSession('task-timer', 'd-hills', ['c-hinata']);
    const { container } = render(<ActiveSortie onFinished={() => undefined} />);

    const timerDisplay = () => container.querySelector('.timer-display')?.textContent;
    expect(timerDisplay()).toBe('0:00');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(timerDisplay()).toBe('0:01');

    fireEvent.click(screen.getByRole('button', { name: '一時停止' }));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(timerDisplay()).toBe('0:01');
  });
});
