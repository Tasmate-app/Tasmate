import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

/** Promise<boolean> で結果を受け取る確認ダイアログのフック */
export function useConfirm() {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const pendingRef = useRef<PendingConfirm | null>(null);

  const settle = useCallback((value: boolean) => {
    const current = pendingRef.current;
    if (current === null) return;
    pendingRef.current = null;
    setPending(null);
    current.resolve(value);
  }, []);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        const previous = pendingRef.current;
        if (previous !== null) {
          pendingRef.current = null;
          previous.resolve(false);
        }
        const request: PendingConfirm = { ...options, resolve };
        pendingRef.current = request;
        setPending(request);
      }),
    [],
  );

  useEffect(
    () => () => {
      const current = pendingRef.current;
      pendingRef.current = null;
      current?.resolve(false);
    },
    [],
  );

  const confirmDialog =
    pending === null ? null : (
      <ConfirmDialog
        open
        title={pending.title}
        message={pending.message}
        confirmLabel={pending.confirmLabel}
        cancelLabel={pending.cancelLabel}
        tone={pending.tone}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    );

  return { confirm, confirmDialog };
}
