// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CalendarTaskModal } from '../src/features/calendar/CalendarTaskModal';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function resetStore(): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState() });
}

beforeEach(resetStore);
afterEach(cleanup);

describe('CalendarTaskModal の繰り返し予定', () => {
  it('「すべて」で全曜日の繰り返し予定を作成する', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '毎日の復習' },
    });
    fireEvent.click(screen.getByLabelText('毎週くり返す'));
    fireEvent.click(screen.getByRole('button', { name: 'すべて' }));
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(useAppStore.getState().recurrenceRules[0]?.daysOfWeek).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });

  it('全曜日選択済みで「すべて」を押すと全解除し、保存時に曜日エラーになる', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '毎日の復習' },
    });
    fireEvent.click(screen.getByLabelText('毎週くり返す'));
    const toggleAll = screen.getByRole('button', { name: 'すべて' });
    fireEvent.click(toggleAll);
    fireEvent.click(toggleAll);
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(
      screen.getByText('繰り返す曜日を1つ以上選択してください。'),
    ).not.toBeNull();
    expect(useAppStore.getState().recurrenceRules).toHaveLength(0);
  });
});

describe('CalendarTaskModal のストップウォッチ予定', () => {
  it('予定日時を持つストップウォッチ予定を作成する', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '英語の復習' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ストップウォッチ' }));
    expect(screen.queryByLabelText('予定時間（分）')).toBeNull();
    expect(screen.queryByLabelText('毎週くり返す')).not.toBeNull();

    fireEvent.click(screen.getByLabelText('開始・終了時刻を指定する'));
    fireEvent.change(screen.getByLabelText('開始時刻'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('終了時刻'), { target: { value: '19:00' } });
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(useAppStore.getState().tasks[0]).toMatchObject({
      title: '英語の復習',
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2026-11-20',
      startTime: '18:00',
      endTime: '19:00',
    });
  });

  it('開始時刻を終了時刻以降へ変更すると時間幅を保って補正し、保存できる', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '英語の復習' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ストップウォッチ' }));
    fireEvent.click(screen.getByLabelText('開始・終了時刻を指定する'));
    fireEvent.change(screen.getByLabelText('開始時刻'), { target: { value: '18:30' } });

    expect((screen.getByLabelText('終了時刻') as HTMLInputElement).value).toBe('18:55');

    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(useAppStore.getState().tasks[0]).toMatchObject({
      title: '英語の復習',
      timerMode: 'stopwatch',
      estimatedMinutes: 0,
      scheduledDate: '2026-11-20',
      startTime: '18:30',
      endTime: '18:55',
    });
  });

  it('ストップウォッチ形式の繰り返し予定を作成する', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '毎日の英語' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'ストップウォッチ' }));
    fireEvent.click(screen.getByLabelText('毎週くり返す'));
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    const rule = useAppStore.getState().recurrenceRules[0];
    expect(rule).toMatchObject({ timerMode: 'stopwatch', estimatedMinutes: 0 });

    const occurrence = useAppStore
      .getState()
      .tasks.find((task) => task.recurrenceId === rule?.id);
    expect(occurrence).toMatchObject({ timerMode: 'stopwatch', estimatedMinutes: 0 });
  });
});

describe('CalendarTaskModal の開始時刻のみ入力', () => {
  it('開始時刻を入れると予定時間から終了時刻を自動計算して保存する', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '英語の復習' },
    });
    fireEvent.click(screen.getByLabelText('開始・終了時刻を指定する'));
    fireEvent.change(screen.getByLabelText('開始時刻'), { target: { value: '09:00' } });
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(useAppStore.getState().tasks[0]).toMatchObject({
      title: '英語の復習',
      scheduledDate: '2026-11-20',
      startTime: '09:00',
      endTime: '09:25',
    });
  });

  it('予定時間を変更すると終了時刻も再計算する', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '英語の復習' },
    });
    fireEvent.click(screen.getByLabelText('開始・終了時刻を指定する'));
    fireEvent.change(screen.getByLabelText('開始時刻'), { target: { value: '09:00' } });
    fireEvent.change(screen.getByLabelText('予定時間（分）'), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(useAppStore.getState().tasks[0]).toMatchObject({
      startTime: '09:00',
      endTime: '10:00',
    });
  });

  it('開始時刻と予定時間が翌日にまたがる場合は保存しない', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '深夜の復習' },
    });
    fireEvent.click(screen.getByLabelText('開始・終了時刻を指定する'));
    fireEvent.change(screen.getByLabelText('開始時刻'), { target: { value: '23:50' } });
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    expect(
      screen.getByText(
        '予定時間が長すぎて終了時刻が翌日になります。開始時刻か予定時間を調整してください。',
      ),
    ).not.toBeNull();
    expect(useAppStore.getState().tasks).toHaveLength(0);
  });
});

describe('CalendarTaskModal の未分類カテゴリー', () => {
  it('未分類を選んで予定を追加すると暗黙に「勉強」へ割り当てない', () => {
    render(
      <CalendarTaskModal open initialDate="2026-11-20" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '未分類の予定' },
    });
    fireEvent.change(screen.getByLabelText('カテゴリー'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    const task = useAppStore.getState().tasks[0];
    expect(task?.category).toBe('未分類');
    expect(task?.categoryId).toBeUndefined();
  });

  it('未分類の予定を編集しても先頭カテゴリーへ変更しない', () => {
    const taskId = useAppStore.getState().createTask({
      title: '未分類の予定',
      description: '',
      category: '',
      estimatedMinutes: 25,
      scheduledDate: '2026-11-20',
    });
    const task = useAppStore.getState().tasks.find((item) => item.id === taskId);

    render(
      <CalendarTaskModal
        open
        initialDate="2026-11-20"
        task={task}
        onClose={() => undefined}
      />,
    );

    expect((screen.getByLabelText('カテゴリー') as HTMLSelectElement).value).toBe('');

    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    expect(
      useAppStore.getState().tasks.find((item) => item.id === taskId),
    ).toMatchObject({
      category: '未分類',
      categoryId: undefined,
    });
  });
});

describe('CalendarTaskModal の削除', () => {
  it('進行中の予定は削除せず、エラーを表示してモーダルを閉じない', () => {
    const taskId = useAppStore.getState().createTask({
      title: '進行中の復習',
      description: '',
      category: '',
      categoryId: 'cat-default-study',
      estimatedMinutes: 25,
      scheduledDate: '2026-11-20',
    });
    useAppStore.getState().startSession(taskId, 'd-hills', ['c-hinata']);
    const task = useAppStore.getState().tasks[0];
    const onClose = vi.fn();

    render(<CalendarTaskModal open initialDate="2026-11-20" task={task} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'この予定を削除' }));

    expect(
      screen.getByText(
        'この予定は削除できませんでした。進行中の場合はタイマーを終了してから操作してください。',
      ),
    ).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(
      useAppStore.getState().tasks.find((item) => item.id === taskId)?.archivedAt,
    ).toBeUndefined();
  });

  it('中断中の予定は中断クエストも破棄して削除し、モーダルを閉じる', () => {
    const taskId = useAppStore.getState().createTask({
      title: '中断中の復習',
      description: '',
      category: '',
      categoryId: 'cat-default-study',
      estimatedMinutes: 25,
      scheduledDate: '2026-11-20',
    });
    useAppStore.getState().startSession(taskId, 'd-hills', ['c-hinata']);
    useAppStore.getState().interruptSession();
    const task = useAppStore.getState().tasks[0];
    const onClose = vi.fn();

    render(<CalendarTaskModal open initialDate="2026-11-20" task={task} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'この予定を削除' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().interruptedQuests).toHaveLength(0);
    expect(
      useAppStore.getState().tasks.find((item) => item.id === taskId)?.archivedAt,
    ).toBeDefined();
  });
});

describe('CalendarTaskModal のルーティン予定', () => {
  it('繰り返し時にルーティンとして作成できる', () => {
    render(
      <CalendarTaskModal open initialDate="2027-01-04" onClose={() => undefined} />,
    );

    fireEvent.change(screen.getByLabelText('予定名（必須）'), {
      target: { value: '朝のストレッチ' },
    });
    fireEvent.click(screen.getByLabelText('毎週くり返す'));
    fireEvent.click(screen.getByLabelText('ルーティン（任意参加）'));
    fireEvent.click(screen.getByRole('button', { name: '予定を追加' }));

    const rule = useAppStore.getState().recurrenceRules[0];
    expect(rule?.isRoutine).toBe(true);
    const occurrence = useAppStore
      .getState()
      .tasks.find((task) => task.recurrenceId === rule?.id);
    expect(occurrence?.isRoutine).toBe(true);
  });
});
