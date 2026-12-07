// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RecurrenceRuleModal } from '../src/features/calendar/RecurrenceRuleModal';
import { initialAppState } from '../src/services/appState';
import { useAppStore } from '../src/stores/appStore';

function resetStore(): void {
  window.localStorage.clear();
  useAppStore.setState({ ...initialAppState() });
}

beforeEach(resetStore);
afterEach(cleanup);

describe('RecurrenceRuleModal の曜日一括選択', () => {
  it('「すべて」で既存ルールを全曜日へ更新する', () => {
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

    render(<RecurrenceRuleModal rule={rule} onClose={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'すべて' }));
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    const updated = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    expect(updated?.daysOfWeek).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('RecurrenceRuleModal のルーティン設定', () => {
  it('ルーティン設定を解除して保存する', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '朝のストレッチ',
      description: '',
      category: '',
      estimatedMinutes: 10,
      daysOfWeek: [1],
      effectiveFrom: '2027-01-04',
      isRoutine: true,
    });
    const rule = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    if (rule === undefined) throw new Error('テスト用の繰り返しルールを作成できません');

    render(<RecurrenceRuleModal rule={rule} onClose={() => undefined} />);

    const checkbox = screen.getByLabelText('ルーティン（任意参加）') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    const updated = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    expect(updated?.isRoutine).toBeUndefined();
  });
});

describe('RecurrenceRuleModal の計測方式', () => {
  it('ストップウォッチへ変更し、生成予定へ反映する', () => {
    const ruleId = useAppStore.getState().createRecurrenceRule({
      title: '毎日の英語',
      description: '',
      category: '',
      estimatedMinutes: 25,
      daysOfWeek: [1],
      startTime: '19:00',
      endTime: '19:25',
      effectiveFrom: '2027-01-04',
    });
    const rule = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    if (rule === undefined) throw new Error('テスト用の繰り返しルールを作成できません');

    render(<RecurrenceRuleModal rule={rule} onClose={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'ストップウォッチ' }));
    expect(screen.queryByLabelText('予定時間（分）')).toBeNull();
    expect(screen.queryByLabelText('終了時刻')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    const updated = useAppStore
      .getState()
      .recurrenceRules.find((candidate) => candidate.id === ruleId);
    expect(updated).toMatchObject({ timerMode: 'stopwatch', estimatedMinutes: 0 });
    expect(updated?.startTime).toBe('19:00');
    expect(updated?.endTime).toBeUndefined();

    const occurrence = useAppStore
      .getState()
      .tasks.find((task) => task.recurrenceId === ruleId);
    expect(occurrence).toMatchObject({ timerMode: 'stopwatch', estimatedMinutes: 0 });
    expect(occurrence?.endTime).toBeUndefined();
  });
});
