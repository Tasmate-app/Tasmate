import { formatWorkDuration } from '@tasmate/core';

export interface HistoryBreakdownItem {
  key: string;
  name: string;
  seconds: number;
  ratio: number;
  archived: boolean;
}

interface HistoryBreakdownListProps {
  items: readonly HistoryBreakdownItem[];
  emptyMessage: string;
}

/** カテゴリー・サブカテゴリー別の作業時間内訳 */
export function HistoryBreakdownList({ items, emptyMessage }: HistoryBreakdownListProps) {
  if (items.length === 0) {
    return <p className="list-item__meta">{emptyMessage}</p>;
  }

  return (
    <ul className="history-breakdown">
      {items.map((item) => (
        <li key={item.key}>
          <div className="history-breakdown__head">
            <span>
              {item.name}
              {item.archived ? '（削除済み）' : ''}
            </span>
            <strong>{formatWorkDuration(item.seconds)}</strong>
          </div>
          <div className="history-breakdown__bar">
            <span style={{ width: `${Math.round(item.ratio * 100)}%` }} />
          </div>
          <span className="history-breakdown__meta">全体の {Math.round(item.ratio * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}
