// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { Task } from '@tasmate/types';
import { CalendarTaskModal } from '../src/features/calendar/CalendarTaskModal';
import { ActiveSortie } from '../src/features/sortie/ActiveSortie';
import { InterruptedQuestList } from '../src/features/sortie/InterruptedQuestList';
import { TaskList } from '../src/features/tasks/TaskList';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-confirm',
    title: '確認テスト',
    description: '',
    category: '勉強',
    categoryId: 'cat-default-study',
    estimatedMinutes: 25,
    scheduledDate: '2026-11-13',
    status: 'planned',
    createdAt: '2026-11-13T00:00:00.000Z',
    updatedAt: '2026-11-13T00:00:00.000Z',
    ...overrides,
  };
}

function resetStore(tasks: Task[] = [makeTask()]): void {
  window.localStorage.clear();
  useAppStore.setState({
    ...initialAppState(),
    tasks,
    activeSession: null,
    interruptedQuests: [],
    lastDeletion: null,
  });
}

function startInterruptedQuest(): void {
  useAppStore.getState().startSession('task-confirm', 'd-hills', ['c-hinata']);
  useAppStore.getState().interruptSession();
}

beforeEach(() => {
  resetStore();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('InterruptedQuestList の確認ダイアログ', () => {
  it('破棄をキャンセルすると中断状態を維持し、確認すると破棄する', async () => {
    startInterruptedQuest();
    render(<InterruptedQuestList />);

    fireEvent.click(screen.getByRole('button', { name: '破棄' }));
    const dialog = screen.getByRole('dialog', { name: '中断中のクエストを破棄' });
    expect(
      within(dialog).getByText(
        '「確認テスト」を破棄します。これまでの報酬は保持されますが、再開できなくなります。',
      ),
    ).not.toBeNull();
    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: '戻る' }));

    fireEvent.click(within(dialog).getByRole('button', { name: '戻る' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().interruptedQuests).toHaveLength(1);
    expect(useAppStore.getState().tasks[0].status).toBe('interrupted');

    fireEvent.click(screen.getByRole('button', { name: '破棄' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: '破棄する' }),
    );
    await waitFor(() => expect(useAppStore.getState().interruptedQuests).toHaveLength(0));
    expect(useAppStore.getState().tasks[0].status).toBe('planned');
  });

  it('失敗をキャンセルすると状態を維持し、確認すると失敗にする', async () => {
    startInterruptedQuest();
    render(<InterruptedQuestList />);

    fireEvent.click(screen.getByRole('button', { name: '失敗にする' }));
    const dialog = screen.getByRole('dialog', { name: 'クエストを失敗にする' });
    expect(
      within(dialog).getByText(
        '「確認テスト」を失敗にします。再開できなくなります。確定済みの報酬と作業履歴は保持されます。',
      ),
    ).not.toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: '戻る' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().interruptedQuests).toHaveLength(1);
    expect(useAppStore.getState().tasks[0].status).toBe('interrupted');

    fireEvent.click(screen.getByRole('button', { name: '失敗にする' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: '失敗にする' }),
    );
    await waitFor(() => expect(useAppStore.getState().tasks[0].status).toBe('failed'));
    expect(useAppStore.getState().interruptedQuests).toHaveLength(0);
  });
});

describe('TaskList の失敗確認', () => {
  it('キャンセルでは変更せず、確認で失敗にする', async () => {
    render(<TaskList />);

    fireEvent.click(screen.getByRole('button', { name: '失敗にする' }));
    const dialog = screen.getByRole('dialog', { name: 'クエストを失敗にする' });
    fireEvent.click(within(dialog).getByRole('button', { name: '戻る' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().tasks[0].status).toBe('planned');

    fireEvent.click(screen.getByRole('button', { name: '失敗にする' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: '失敗にする' }),
    );
    await waitFor(() => expect(useAppStore.getState().tasks[0].status).toBe('failed'));
  });
});

describe('CalendarTaskModal の失敗確認', () => {
  it('編集モーダル上で確認し、キャンセルでは閉じず確認で失敗にして閉じる', async () => {
    const task = makeTask();
    resetStore([task]);
    const onClose = vi.fn();
    render(
      <CalendarTaskModal
        open
        initialDate="2026-11-13"
        task={task}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'この予定を失敗にする' }));
    const dialog = screen.getByRole('dialog', { name: 'クエストを失敗にする' });
    fireEvent.click(within(dialog).getByRole('button', { name: '戻る' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'クエストを失敗にする' })).toBeNull());
    expect(screen.getByRole('dialog', { name: '予定を編集' })).not.toBeNull();
    expect(useAppStore.getState().tasks[0].status).toBe('planned');
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'この予定を失敗にする' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'クエストを失敗にする' })).getByRole('button', {
        name: '失敗にする',
      }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(useAppStore.getState().tasks[0].status).toBe('failed');
  });
});

describe('ActiveSortie の取り消し確認', () => {
  it('取り消しは記録なしの説明を表示し、続けるでは状態を維持、取り消すで記録を残さず終了する', async () => {
    useAppStore.getState().startSession('task-confirm', 'd-hills', ['c-hinata']);
    render(<ActiveSortie onFinished={() => undefined} />);

    const cancelButton = screen.getByRole('button', { name: '取り消し（記録なし）' });
    const finishButton = screen.getByRole('button', { name: '完了' });
    expect(cancelButton.closest('.btn-row')).not.toBe(finishButton.closest('.btn-row'));
    expect(screen.getByRole('button', { name: '中断' }).closest('.btn-row')).toBe(
      cancelButton.closest('.btn-row'),
    );

    fireEvent.click(cancelButton);
    const dialog = screen.getByRole('dialog', { name: '出撃を取り消す' });
    expect(
      within(dialog).getByText('作業記録と報酬は保存されません。取り消しますか？'),
    ).not.toBeNull();
    const continueButton = within(dialog).getByRole('button', { name: '続ける' });
    expect(document.activeElement).toBe(continueButton);

    fireEvent.click(continueButton);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().activeSession).not.toBeNull();
    expect(useAppStore.getState().sessionHistory).toHaveLength(0);
    expect(useAppStore.getState().rewards).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: '取り消し（記録なし）' }));
    fireEvent.click(
      within(screen.getByRole('dialog', { name: '出撃を取り消す' })).getByRole('button', {
        name: '取り消す',
      }),
    );
    await waitFor(() => expect(useAppStore.getState().activeSession).toBeNull());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useAppStore.getState().sessionHistory).toHaveLength(0);
    expect(useAppStore.getState().rewards).toHaveLength(0);
  });

  it('Escape で確認を閉じた場合は進行中の作業を維持する', async () => {
    useAppStore.getState().startSession('task-confirm', 'd-hills', ['c-hinata']);
    render(<ActiveSortie onFinished={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: '取り消し（記録なし）' }));
    expect(screen.getByRole('dialog', { name: '出撃を取り消す' })).not.toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(useAppStore.getState().activeSession).not.toBeNull();
  });
});
