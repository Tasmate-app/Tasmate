import { expect, test } from '@playwright/test';
import { seedCompletedTutorial } from './helpers';

test.beforeEach(async ({ page }) => {
  await seedCompletedTutorial(page);
});

test('クエスト作成: 空送信でインラインエラーを表示し、入力を修正すると消える', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();

  const titleInput = page.getByLabel('クエスト名（必須）');
  await page.getByRole('button', { name: 'クエストを追加', exact: true }).click();

  const error = page.getByRole('alert');
  await expect(error).toHaveText('クエスト名を入力してください。');
  await expect(error).toHaveAttribute('id', 'quest-title-error');
  await expect(titleInput).toHaveAttribute('aria-invalid', 'true');
  await expect(titleInput).toHaveAttribute('aria-describedby', 'quest-title-error');
  await expect(titleInput).toBeFocused();

  await titleInput.fill('E2E入力チェック');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(titleInput).not.toHaveAttribute('aria-invalid', 'true');
});

test('入力中のクエスト作成モーダルは背景クリックと Escape で破棄確認を出す', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  const titleInput = page.getByLabel('クエスト名（必須）');
  await titleInput.fill('破棄しない入力');

  await page.mouse.click(8, 8);
  const discardDialog = page.getByRole('dialog', { name: '入力内容を破棄しますか？' });
  await expect(discardDialog).toBeVisible();
  await expect(discardDialog.getByRole('button', { name: '編集を続ける' })).toBeFocused();

  await discardDialog.getByRole('button', { name: '編集を続ける' }).click();
  await expect(discardDialog).toHaveCount(0);
  await expect(titleInput).toHaveValue('破棄しない入力');

  await page.keyboard.press('Escape');
  await expect(discardDialog).toBeVisible();
  await discardDialog.getByRole('button', { name: '破棄する' }).click();
  await expect(page.getByRole('dialog', { name: '新しいクエストを作成' })).toHaveCount(0);

  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  await expect(page.getByLabel('クエスト名（必須）')).toHaveValue('');
});

test('未入力のモーダルは確認なしで閉じ、ストップウォッチ開始は閉じる操作でも確認する', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  await page.mouse.click(8, 8);
  await expect(page.getByRole('dialog', { name: '新しいクエストを作成' })).toHaveCount(0);
  await expect(
    page.getByRole('dialog', { name: '入力内容を破棄しますか？' }),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'ストップウォッチで開始' }).click();
  const taskInput = page.getByLabel('タスク名（必須）');
  await taskInput.fill('数学の問題集');
  await page.getByRole('button', { name: '閉じる', exact: true }).click();

  const discardDialog = page.getByRole('dialog', { name: '入力内容を破棄しますか？' });
  await expect(discardDialog).toBeVisible();
  await discardDialog.getByRole('button', { name: '編集を続ける' }).click();
  await expect(taskInput).toHaveValue('数学の問題集');

  await page.getByRole('button', { name: '閉じる', exact: true }).click();
  await discardDialog.getByRole('button', { name: '破棄する' }).click();
  await expect(
    page.getByRole('dialog', { name: 'ストップウォッチで開始' }),
  ).toHaveCount(0);
});

