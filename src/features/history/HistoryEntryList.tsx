import type { HistoryEntry } from '@tasmate/types';
import { formatWorkDuration } from '@tasmate/core';
import { Badge } from '../../components/ui/Badge';

interface HistoryEntryListProps {
  entries: readonly HistoryEntry[];
  emptyMessage: string;
  onDelete?: (sessionId: string, taskTitle: string) => void;
  onEdit?: (entry: HistoryEntry) => void;
  canEdit?: (entry: HistoryEntry) => boolean;
}

const entryDateFormatter = new Intl.DateTimeFormat('ja-JP', {
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatEntryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return entryDateFormatter.format(date);
}

/** 作業セッションの一覧。onDelete / onEdit を渡したときだけ各ボタンを表示する */
export function HistoryEntryList({
  entries,
  emptyMessage,
  onDelete,
  onEdit,
  canEdit,
}: HistoryEntryListProps) {
  if (entries.length === 0) {
    return <p className="list-item__meta">{emptyMessage}</p>;
  }

  return (
    <ul className="list history-list">
      {entries.map((entry) => (
        <li key={entry.sessionId} className="list-item">
          <div className="history-entry__head">
            <span className="list-item__title">{entry.taskTitle}</span>
            <div className="history-entry__actions">
              <Badge tone={entry.completed ? 'success' : 'warning'}>
                {entry.completed ? '完了' : '中断'}
              </Badge>
              {onEdit !== undefined && (canEdit === undefined || canEdit(entry)) && (
                <button
                  type="button"
                  className="history-entry__edit"
                  aria-label={`${entry.taskTitle}のクエスト情報を編集`}
                  onClick={() => onEdit(entry)}
                >
                  編集
                </button>
              )}
              {onDelete !== undefined && (
                <button
                  type="button"
                  className="history-entry__delete"
                  aria-label={`${entry.taskTitle}の作業セッションを削除`}
                  onClick={() => onDelete(entry.sessionId, entry.taskTitle)}
                >
                  削除
                </button>
              )}
            </div>
          </div>
          <div className="list-item__meta">
            {formatEntryDate(entry.startedAt)}・{entry.categoryName}
            {entry.subCategoryName !== null && ` / ${entry.subCategoryName}`}
          </div>
          <div className="history-entry__duration">
            {formatWorkDuration(entry.durationSeconds)}
          </div>
        </li>
      ))}
    </ul>
  );
}
