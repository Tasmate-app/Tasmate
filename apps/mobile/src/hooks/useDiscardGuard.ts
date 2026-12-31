import { useCallback, useRef } from 'react';
import { confirmDiscard } from '../lib/confirmDiscard';

/**
 * フォームモーダルの閉じる操作を保護する。
 * 未保存の変更がある場合だけ破棄確認を出し、変更がなければそのまま閉じる。
 */
export function useDiscardGuard(dirty: boolean, close: () => void): () => void {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const closeRef = useRef(close);
  closeRef.current = close;

  return useCallback(() => {
    if (!dirtyRef.current) {
      closeRef.current();
      return;
    }
    confirmDiscard(() => closeRef.current());
  }, []);
}
