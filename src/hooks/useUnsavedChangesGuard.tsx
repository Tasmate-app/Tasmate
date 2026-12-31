import { useCallback } from 'react';
import { useConfirm } from './useConfirm';

/**
 * フォームモーダルの閉じる操作を保護する。
 * 未保存の変更がある場合だけ破棄確認を出し、変更がなければそのまま閉じる。
 */
export function useUnsavedChangesGuard(dirty: boolean, close: () => void) {
  const { confirm, confirmDialog } = useConfirm();

  const requestClose = useCallback(async () => {
    if (!dirty) {
      close();
      return;
    }
    const ok = await confirm({
      title: '入力内容を破棄しますか？',
      message: '入力した内容は保存されません。',
      confirmLabel: '破棄する',
      cancelLabel: '編集を続ける',
    });
    if (ok) close();
  }, [confirm, dirty, close]);

  return { confirm, confirmDialog, requestClose };
}
