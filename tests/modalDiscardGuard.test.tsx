// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CalendarTaskModal } from '../src/features/calendar/CalendarTaskModal';
import { RecurrenceRuleModal } from '../src/features/calendar/RecurrenceRuleModal';
import { QuestCreateModal } from '../src/features/sortie/QuestCreateModal';
import { StopwatchStartModal } from '../src/features/sortie/StopwatchStartModal';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function resetStore(): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState() });
}

beforeEach(resetStore);
afterEach(cleanup);

function QuestCreateHarness() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        クエスト作成を開く
      </button>
      <QuestCreateModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function StopwatchHarness() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        ストップウォッチを開く
      </button>
      <StopwatchStartModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function CalendarHarness() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        予定作成を開く
      </button>
      <CalendarTaskModal
        open={open}
        initialDate="2026-11-20"
        onClose={() => setOpen(false)}
      />
    </>
  );
}

describe('モーダルの入力破棄ガード', () => {
  it('クエスト作成: 入力済みなら背景クリックで確認し、キャンセルで入力を保持する', () => {
    render(<QuestCreateHarness />);
    const titleInput = screen.getByLabelText('クエスト名（必須）') as HTMLInputElement;
    fireEvent.change(titleInput, { target: { value: '英語の復習' } });

    fireEvent.click(screen.getByRole('dialog', { name: '新しいクエストを作成' }));

    const confirmDialog = screen.getByRole('dialog', { name: '入力内容を破棄しますか？' });
    expect(confirmDialog).not.toBeNull();
    expect(screen.getByRole('dialog', { name: '新しいクエストを作成' })).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));

    expect(screen.queryByRole('dialog', { name: '入力内容を破棄しますか？' })).toBeNull();
    expect(titleInput.value).toBe('英語の復習');
  });

  it('クエスト作成: 破棄を選ぶと閉じ、再度開くと入力が消えている', async () => {
    render(<QuestCreateHarness />);
    fireEvent.change(screen.getByLabelText('クエスト名（必須）'), {
      target: { value: '破棄する入力' },
    });

    fireEvent.click(screen.getByRole('dialog', { name: '新しいクエストを作成' }));
    fireEvent.click(screen.getByRole('button', { name: '破棄する' }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: '新しいクエストを作成' })).toBeNull(),
    );

    fireEvent.click(screen.getByRole('button', { name: 'クエスト作成を開く' }));
    const reopenedTitle = screen.getByLabelText('クエスト名（必須）') as HTMLInputElement;
    expect(reopenedTitle.value).toBe('');
  });

  it('クエスト作成: 未入力なら確認せず背景クリックで閉じる', () => {
    render(<QuestCreateHarness />);

    fireEvent.click(screen.getByRole('dialog', { name: '新しいクエストを作成' }));

    expect(screen.queryByRole('dialog', { name: '入力内容を破棄しますか？' })).toBeNull();
    expect(screen.queryByRole('dialog', { name: '新しいクエストを作成' })).toBeNull();
  });

  it('ストップウォッチ開始: 入力済みなら Escape で確認し、破棄で閉じる', async () => {
    render(<StopwatchHarness />);
    fireEvent.change(screen.getByLabelText('タスク名（必須）'), {
      target: { value: '数学の問題集' },
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: '入力内容を破棄しますか？' })).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(screen.getByRole('dialog', { name: 'ストップウォッチで開始' })).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '閉じる' }));
    fireEvent.click(screen.getByRole('button', { name: '破棄する' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'ストップウォッチで開始' })).toBeNull(),
    );
  });

  it('予定追加: 入力済みならキャンセルで確認する', () => {
    render(<CalendarHarness />);
    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '英語の長文読解' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));

    expect(screen.getByRole('dialog', { name: '入力内容を破棄しますか？' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '編集を続ける' }));
    expect(screen.getByRole('dialog', { name: '予定を追加' })).not.toBeNull();
  });

  it('繰り返し編集: 変更がなければそのまま閉じ、変更があれば確認する', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '毎日の復習',
      description: '',
      category: '',
      estimatedMinutes: 25,
      daysOfWeek: [1],
      effectiveFrom: '2026-11-16',
    });
    const rule = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    if (rule === undefined) throw new Error('テスト用の繰り返しルールを作成できません');
    const onClose = () => undefined;

    const { rerender } = render(<RecurrenceRuleModal rule={rule} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(screen.queryByRole('dialog', { name: '入力内容を破棄しますか？' })).toBeNull();

    rerender(<RecurrenceRuleModal rule={rule} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '毎日の復習（変更）' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(screen.getByRole('dialog', { name: '入力内容を破棄しますか？' })).not.toBeNull();
  });
});
