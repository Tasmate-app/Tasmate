import { useEffect, useRef, useState, type FocusEvent } from 'react';
import type { PendingDeletion } from '@tasmate/core';
import { useAppStore } from '../../stores/appStore';

const UNDO_VISIBLE_MS = 6000;

const KIND_LABELS: Record<PendingDeletion['kind'], string> = {
  task: 'クエスト',
  category: 'カテゴリー',
  subCategory: 'サブカテゴリー',
  recurrenceRule: '繰り返し',
  session: '作業セッション',
};

interface UndoToastContentProps {
  lastDeletion: PendingDeletion;
  hasSupportEvent: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

function UndoToastContent({
  lastDeletion,
  hasSupportEvent,
  onUndo,
  onDismiss,
}: UndoToastContentProps) {
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const paused = hovered || focusWithin;
  const remainingRef = useRef<number | null>(null);

  useEffect(() => {
    if (remainingRef.current === null) {
      remainingRef.current = Math.max(
        0,
        Date.parse(lastDeletion.deletedAt) + UNDO_VISIBLE_MS - Date.now(),
      );
    }
    if (paused) return undefined;
    const startedAt = Date.now();
    const timer = window.setTimeout(onDismiss, remainingRef.current ?? 0);
    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAt;
      remainingRef.current = Math.max(0, (remainingRef.current ?? 0) - elapsed);
    };
  }, [paused, onDismiss, lastDeletion]);

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    setFocusWithin(false);
  };

  return (
    <aside
      className={`undo-toast${hasSupportEvent ? ' undo-toast--stacked' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="削除の取り消し"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocusWithin(true)}
      onBlur={handleBlur}
    >
      <p className="undo-toast__message">
        {KIND_LABELS[lastDeletion.kind]}「{lastDeletion.label}」を削除しました
      </p>
      <button type="button" className="undo-toast__action" onClick={onUndo}>
        元に戻す
      </button>
      <button
        type="button"
        className="undo-toast__close"
        aria-label="削除の通知を閉じる"
        onClick={onDismiss}
      >
        ×
      </button>
    </aside>
  );
}

/** 削除直後に「元に戻す」操作を提示する */
export function UndoToast() {
  const lastDeletion = useAppStore((s) => s.lastDeletion);
  const undoLastDeletion = useAppStore((s) => s.undoLastDeletion);
  const dismissLastDeletion = useAppStore((s) => s.dismissLastDeletion);
  const hasSupportEvent = useAppStore((s) => s.supportEvents.some((event) => !event.seen));

  if (lastDeletion === null) return null;

  return (
    <UndoToastContent
      key={`${lastDeletion.kind}:${lastDeletion.id}:${lastDeletion.deletedAt}`}
      lastDeletion={lastDeletion}
      hasSupportEvent={hasSupportEvent}
      onUndo={undoLastDeletion}
      onDismiss={dismissLastDeletion}
    />
  );
}
