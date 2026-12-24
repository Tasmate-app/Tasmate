// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ConfirmDialog } from '../src/components/ui/ConfirmDialog';
import { Modal } from '../src/components/ui/Modal';
import { useConfirm } from '../src/hooks/useConfirm';

afterEach(() => {
  cleanup();
  document.body.style.overflow = '';
  vi.restoreAllMocks();
});

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        モーダルを開く
      </button>
      <Modal open={open} onClose={() => setOpen(false)} ariaLabel="テストモーダル">
        <button type="button">最初の操作</button>
        <button type="button">最後の操作</button>
      </Modal>
    </>
  );
}

function ConfirmHarness() {
  const { confirm, confirmDialog } = useConfirm();
  const [results, setResults] = useState<boolean[]>([]);

  const openConfirm = async () => {
    const ok = await confirm({
      title: '削除の確認',
      message: 'この項目を削除しますか？',
      confirmLabel: '削除する',
      cancelLabel: '戻る',
    });
    setResults((current) => [...current, ok]);
  };

  return (
    <>
      <button type="button" onClick={() => void openConfirm()}>
        確認を開く
      </button>
      <output aria-label="確認結果">{results.join(',')}</output>
      {confirmDialog}
    </>
  );
}

describe('共通 Modal', () => {
  it('ネイティブ dialog を開き、背景スクロールを抑止して元のフォーカスへ戻す', () => {
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'モーダルを開く' });
    trigger.focus();
    document.body.style.overflow = 'auto';

    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'テストモーダル' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: '最初の操作' }),
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab と Shift+Tab がモーダル内のフォーカス可能要素を循環する', () => {
    render(<ModalHarness />);
    fireEvent.click(screen.getByRole('button', { name: 'モーダルを開く' }));

    const first = screen.getByRole('button', { name: '最初の操作' });
    const last = screen.getByRole('button', { name: '最後の操作' });

    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(document.activeElement).toBe(first);

    first.focus();
    fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('背景クリックで閉じ、閉じた後に元の要素へフォーカスが戻る', () => {
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'モーダルを開く' });
    trigger.focus();
    fireEvent.click(trigger);

    fireEvent.click(screen.getByRole('dialog', { name: 'テストモーダル' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('背景クリックを無効にできる', () => {
    function StaticModal() {
      return (
        <Modal open onClose={() => undefined} ariaLabel="固定モーダル" closeOnBackdrop={false}>
          <button type="button">操作</button>
        </Modal>
      );
    }

    render(<StaticModal />);
    const dialog = screen.getByRole('dialog', { name: '固定モーダル' });
    fireEvent.click(dialog);
    expect(screen.getByRole('dialog', { name: '固定モーダル' })).toBe(dialog);
  });
});

describe('ConfirmDialog と useConfirm', () => {
  it('既定フォーカスをキャンセルに置き、Promise<boolean> で結果を返す', async () => {
    render(<ConfirmHarness />);
    const trigger = screen.getByRole('button', { name: '確認を開く' });
    trigger.focus();

    fireEvent.click(trigger);

    const dialog = screen.getByRole('dialog', { name: '削除の確認' });
    expect(dialog.textContent).toContain('この項目を削除しますか？');
    const cancel = screen.getByRole('button', { name: '戻る' });
    expect(document.activeElement).toBe(cancel);

    fireEvent.click(cancel);
    await waitFor(() =>
      expect(screen.getByLabelText('確認結果').textContent).toBe('false'),
    );
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: '削除する' }));
    await waitFor(() =>
      expect(screen.getByLabelText('確認結果').textContent).toBe('false,true'),
    );
  });

  it('Escape で閉じた場合は false を返す', async () => {
    render(<ConfirmHarness />);
    fireEvent.click(screen.getByRole('button', { name: '確認を開く' }));
    expect(screen.getByRole('dialog', { name: '削除の確認' })).not.toBeNull();

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.getByLabelText('確認結果').textContent).toBe('false'),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('ConfirmDialog 単体', () => {
  it('確認ボタンとキャンセルボタンを表示する', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="破棄の確認"
        message="破棄しますか？"
        confirmLabel="破棄する"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getByRole('dialog', { name: '破棄の確認' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '破棄する' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
