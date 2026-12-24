// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Task, WorkSession } from '@tasmate/types';
import { formatShortDateLabel, initialAppState, toDateKey } from '@tasmate/core';
import { HistoryPage } from '../src/features/history/HistoryPage';
import { useAppStore } from '../src/stores/appStore';

function makeSession({
  id,
  daysAgo,
  categoryId,
  categoryName,
  title,
  durationSeconds,
}: {
  id: string;
  daysAgo: number;
  categoryId: string;
  categoryName: string;
  title: string;
  durationSeconds: number;
}): WorkSession {
  const endedAt = new Date();
  endedAt.setHours(12, 0, 0, 0);
  endedAt.setDate(endedAt.getDate() - daysAgo);
  const startedAt = new Date(endedAt.getTime() - durationSeconds * 1000);
  return {
    id,
    taskId: `task-${id}`,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    accumulatedSeconds: 0,
    state: 'idle',
    result: 'completed',
    destinationId: 'd-hills',
    assignedCharacterIds: [],
    taskTitleSnapshot: title,
    categoryIdSnapshot: categoryId,
    categoryNameSnapshot: categoryName,
  };
}

function renderHistoryPage() {
  return render(
    <MemoryRouter>
      <HistoryPage />
    </MemoryRouter>,
  );
}

function makeCompletedTask({
  id,
  title,
  categoryId,
  categoryName,
}: {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
}): Task {
  return {
    id,
    title,
    description: '',
    category: categoryName,
    categoryId,
    estimatedMinutes: 10,
    scheduledDate: '2026-10-19',
    status: 'completed',
    createdAt: '2026-10-19T00:00:00.000Z',
    updatedAt: '2026-10-19T00:00:00.000Z',
  };
}

function categoryBreakdown(): HTMLElement {
  const heading = screen.getByRole('heading', { name: /^期間のカテゴリー別/ });
  const card = heading.closest('section');
  if (card === null) throw new Error('カテゴリー別カードが見つかりません');
  return within(card).getByRole('list');
}

function dayBreakdownCard(): HTMLElement {
  const heading = screen.getByRole('heading', { name: '日別の内訳' });
  const card = heading.closest('section');
  if (card === null) throw new Error('日別の内訳カードが見つかりません');
  return card;
}

beforeEach(() => {
  useAppStore.setState({
    ...initialAppState(),
    lastDeletion: null,
    tasks: [
      makeCompletedTask({
        id: 'task-inside',
        title: '今日の作業',
        categoryId: 'cat-default-study',
        categoryName: '勉強',
      }),
      makeCompletedTask({
        id: 'task-outside-day',
        title: '20日前の作業',
        categoryId: 'cat-default-work',
        categoryName: '作業',
      }),
    ],
    sessionHistory: [
      makeSession({
        id: 'inside',
        daysAgo: 0,
        categoryId: 'cat-default-study',
        categoryName: '勉強',
        title: '今日の作業',
        durationSeconds: 600,
      }),
      makeSession({
        id: 'outside-day',
        daysAgo: 20,
        categoryId: 'cat-default-work',
        categoryName: '作業',
        title: '20日前の作業',
        durationSeconds: 1200,
      }),
    ],
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HistoryPage のカテゴリー別期間', () => {
  it('日単位では表示期間外のカテゴリーを集計しない', () => {
    renderHistoryPage();

    const breakdown = categoryBreakdown();
    expect(within(breakdown).queryByText('勉強')).not.toBeNull();
    expect(within(breakdown).queryByText('作業')).toBeNull();
    expect(screen.getByText('20日前の作業')).not.toBeNull();
  });

  it('週単位に切り替えると期間内のカテゴリーが追加される', () => {
    renderHistoryPage();

    fireEvent.click(screen.getByRole('button', { name: '週' }));

    expect(screen.getByRole('heading', { name: '期間のカテゴリー別（直近8週）' })).not.toBeNull();
    const breakdown = categoryBreakdown();
    expect(within(breakdown).queryByText('勉強')).not.toBeNull();
    expect(within(breakdown).queryByText('作業')).not.toBeNull();
  });
});

describe('HistoryPage の作業セッション削除', () => {
  it('確認後に作業セッションを履歴から削除できる', async () => {
    renderHistoryPage();

    fireEvent.click(
      screen.getByRole('button', { name: '今日の作業の作業セッションを削除' }),
    );

    const dialog = screen.getByRole('dialog', { name: '作業セッションを削除' });
    expect(within(dialog).getByText(/削除直後は「元に戻す」から復元できます/)).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: '削除する' }));

    await waitFor(() => {
      expect(useAppStore.getState().sessionHistory.some((session) => session.id === 'inside')).toBe(
        false,
      );
    });
    expect(useAppStore.getState().lastDeletion).toMatchObject({ kind: 'session' });
    expect(screen.queryAllByText('今日の作業')).toHaveLength(0);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('確認をキャンセルした場合は削除しない', async () => {
    renderHistoryPage();

    fireEvent.click(
      screen.getByRole('button', { name: '今日の作業の作業セッションを削除' }),
    );

    const dialog = screen.getByRole('dialog', { name: '作業セッションを削除' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'キャンセル' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().sessionHistory.some((session) => session.id === 'inside')).toBe(
      true,
    );
    expect(useAppStore.getState().lastDeletion).toBeNull();
    expect(screen.queryAllByText('今日の作業').length).toBeGreaterThan(0);
  });

  it('Escapeで確認を閉じた場合は削除しない', () => {
    renderHistoryPage();

    fireEvent.click(
      screen.getByRole('button', { name: '今日の作業の作業セッションを削除' }),
    );
    expect(screen.getByRole('dialog', { name: '作業セッションを削除' })).not.toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useAppStore.getState().sessionHistory.some((session) => session.id === 'inside')).toBe(
      true,
    );
  });
});

describe('HistoryPage の完了クエスト編集', () => {
  it('履歴からタイトルとカテゴリーを変更できる', () => {
    renderHistoryPage();

    fireEvent.click(
      screen.getByRole('button', { name: '今日の作業のクエスト情報を編集' }),
    );
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/クエスト名/), {
      target: { value: '修正後の作業' },
    });
    fireEvent.change(within(dialog).getByLabelText(/^カテゴリー$/), {
      target: { value: 'cat-default-work' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '保存' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getAllByText('修正後の作業').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('今日の作業')).toHaveLength(0);

    const task = useAppStore.getState().tasks.find((item) => item.id === 'task-inside');
    expect(task).toMatchObject({
      title: '修正後の作業',
      categoryId: 'cat-default-work',
      category: '作業',
    });
    const session = useAppStore
      .getState()
      .sessionHistory.find((item) => item.id === 'inside');
    expect(session).toMatchObject({
      taskTitleSnapshot: '修正後の作業',
      categoryIdSnapshot: 'cat-default-work',
      categoryNameSnapshot: '作業',
    });
  });
});

describe('HistoryPage の日別内訳', () => {
  it('日付を選ぶとその日の内訳に切り替わる', () => {
    const targetDate = new Date();
    targetDate.setHours(12, 0, 0, 0);
    targetDate.setDate(targetDate.getDate() - 2);
    const targetKey = toDateKey(targetDate);

    useAppStore.setState({
      sessionHistory: [
        makeSession({
          id: 'day-today',
          daysAgo: 0,
          categoryId: 'cat-default-study',
          categoryName: '勉強',
          title: '今日の作業',
          durationSeconds: 600,
        }),
        makeSession({
          id: 'day-two-ago',
          daysAgo: 2,
          categoryId: 'cat-default-work',
          categoryName: '作業',
          title: '2日前の作業',
          durationSeconds: 1800,
        }),
      ],
    });

    renderHistoryPage();

    const todayCard = dayBreakdownCard();
    expect(within(todayCard).getByText(/合計 10分/)).not.toBeNull();
    expect(within(todayCard).getByText('今日の作業')).not.toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: formatShortDateLabel(targetKey) }),
    );

    const targetCard = dayBreakdownCard();
    expect(within(targetCard).getByText(/合計 30分/)).not.toBeNull();
    expect(within(targetCard).getByText('2日前の作業')).not.toBeNull();
    expect(within(targetCard).queryByText('今日の作業')).toBeNull();
  });
});
