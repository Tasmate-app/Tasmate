// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { HistoryEntry } from '@tasmate/types';
import { HistoryEntryList } from '../src/features/history/HistoryEntryList';

function makeEntry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    sessionId: 'session-1',
    taskId: 'task-1',
    taskTitle: '数学の演習',
    startedAt: '2026-10-21T09:05:00',
    endedAt: '2026-10-21T09:35:00',
    dateKey: '2026-10-21',
    categoryId: 'cat-study',
    categoryName: '勉強',
    categoryArchived: false,
    subCategoryId: null,
    subCategoryName: null,
    subCategoryArchived: false,
    durationSeconds: 1500,
    result: 'completed',
    completed: true,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('HistoryEntryList の日時表示', () => {
  it('開始時刻を現行と同じ日本語形式で表示する', () => {
    const entry = makeEntry();
    render(<HistoryEntryList entries={[entry]} emptyMessage="履歴なし" />);

    const expected = new Date(entry.startedAt).toLocaleString('ja-JP', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    expect(screen.getByText(new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).not.toBeNull();
  });

  it('不正な日付は ISO 文字列をそのまま表示する', () => {
    render(
      <HistoryEntryList
        entries={[makeEntry({ startedAt: 'not-a-date' })]}
        emptyMessage="履歴なし"
      />,
    );

    expect(screen.getByText(/not-a-date/)).not.toBeNull();
  });

  it('行数に関係なく Intl.DateTimeFormat の生成は1回に抑える', async () => {
    const OriginalDateTimeFormat = Intl.DateTimeFormat;
    const formatterSpy = vi
      .spyOn(Intl, 'DateTimeFormat')
      .mockImplementation(function (this: unknown, ...args: unknown[]) {
        return new OriginalDateTimeFormat(
          ...(args as ConstructorParameters<typeof Intl.DateTimeFormat>),
        );
      } as unknown as typeof Intl.DateTimeFormat);
    const { HistoryEntryList: FreshHistoryEntryList } = await import(
      '../src/features/history/HistoryEntryList'
    );
    const callsAfterImport = formatterSpy.mock.calls.length;
    expect(callsAfterImport).toBeGreaterThanOrEqual(1);

    render(
      <FreshHistoryEntryList
        entries={[
          makeEntry({ sessionId: 'session-1' }),
          makeEntry({ sessionId: 'session-2' }),
          makeEntry({ sessionId: 'session-3' }),
        ]}
        emptyMessage="履歴なし"
      />,
    );

    expect(formatterSpy.mock.calls.length).toBe(callsAfterImport);
  });
});
