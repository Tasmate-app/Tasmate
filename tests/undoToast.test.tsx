// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { UndoToast } from '../src/components/game/UndoToast';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function resetStore(): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState(), lastDeletion: null });
}

beforeEach(resetStore);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function deleteTaskForToast(): void {
  const taskId = useAppStore.getState().createTask({
    title: '英語の復習',
    description: '',
    category: '',
    categoryId: 'cat-default-study',
    estimatedMinutes: 25,
  });
  useAppStore.getState().deleteTask(taskId);
}

describe('UndoToast', () => {
  it('削除したクエストを「元に戻す」ボタンから復元できる', () => {
    const taskId = useAppStore.getState().createTask({
      title: '英語の復習',
      description: '',
      category: '',
      categoryId: 'cat-default-study',
      estimatedMinutes: 25,
    });
    useAppStore.getState().deleteTask(taskId);

    render(<UndoToast />);
    expect(screen.getByText('クエスト「英語の復習」を削除しました')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '元に戻す' }));

    expect(useAppStore.getState().tasks.find((task) => task.id === taskId)?.archivedAt).toBeUndefined();
    expect(screen.queryByText('クエスト「英語の復習」を削除しました')).toBeNull();
  });
});

describe('UndoToast の自動消滅', () => {
  it('ホバー中は消えず、離れると残り時間で消える', () => {
    vi.useFakeTimers();
    deleteTaskForToast();
    render(<UndoToast />);
    const toast = screen.getByRole('status', { name: '削除の取り消し' });

    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    expect(screen.getByText('クエスト「英語の復習」を削除しました')).not.toBeNull();

    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(screen.getByText('クエスト「英語の復習」を削除しました')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('クエスト「英語の復習」を削除しました')).toBeNull();
  });

  it('フォーカス中は消えず、外れると残り時間で消える', () => {
    vi.useFakeTimers();
    deleteTaskForToast();
    render(<UndoToast />);
    const undoButton = screen.getByRole('button', { name: '元に戻す' });
    const closeButton = screen.getByRole('button', { name: '削除の通知を閉じる' });

    fireEvent.focus(undoButton);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByRole('status', { name: '削除の取り消し' })).not.toBeNull();

    closeButton.focus();
    fireEvent.blur(undoButton, { relatedTarget: closeButton });
    fireEvent.blur(closeButton, { relatedTarget: null });
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByText('クエスト「英語の復習」を削除しました')).toBeNull();
  });

  it('ホバー中に新しい削除が発生すると新しい通知の残り時間で計測する', () => {
    vi.useFakeTimers();
    deleteTaskForToast();
    render(<UndoToast />);
    const toast = screen.getByRole('status', { name: '削除の取り消し' });
    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    deleteTaskForToast();
    expect(screen.getByText('クエスト「英語の復習」を削除しました')).not.toBeNull();
    fireEvent.mouseLeave(screen.getByRole('status', { name: '削除の取り消し' }));
    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(screen.getByText('クエスト「英語の復習」を削除しました')).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('クエスト「英語の復習」を削除しました')).toBeNull();
  });
});
