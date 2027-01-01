import { expect, test } from '@playwright/test';
import { seedCompletedTutorial } from './helpers';

test.beforeEach(async ({ page }) => {
  await seedCompletedTutorial(page);
});

test('設定のリセットモーダルはネイティブ dialog としてフォーカスを閉じ込め、Escape で閉じてフォーカスを戻す', async ({
  page,
}) => {
  await page.goto('/settings');
  const trigger = page.getByRole('button', { name: 'リセット', exact: true });
  await trigger.focus();
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'すべてのデータをリセット' });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.tagName)).toBe('DIALOG');
  await expect.poll(() => dialog.evaluate((element) => element.hasAttribute('open'))).toBe(true);
  await expect(page.getByLabel('確認入力')).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');

  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'キャンセル' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('確認入力')).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('モーダルは背景クリックで閉じる', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'リセット', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'すべてのデータをリセット' });
  await expect(dialog).toBeVisible();

  await page.mouse.click(8, 8);

  await expect(dialog).toHaveCount(0);
});

test('出撃の取り消しは確認し、続ける・Escape では継続、取り消すと記録を残さない', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  await page.getByLabel('クエスト名（必須）').fill('取消確認E2E');
  await page.getByRole('button', { name: 'クエストを追加', exact: true }).click();
  await page.getByRole('button', { name: '出撃（作業開始）' }).click();
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();

  const cancelTrigger = page.getByRole('button', { name: '取り消し（記録なし）' });
  await cancelTrigger.click();
  const dialog = page.getByRole('dialog', { name: '出撃を取り消す' });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByText('作業記録と報酬は保存されません。取り消しますか？'),
  ).toBeVisible();
  await expect(dialog.getByRole('button', { name: '続ける' })).toBeFocused();

  await dialog.getByRole('button', { name: '続ける' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();

  await cancelTrigger.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();

  await cancelTrigger.click();
  await dialog.getByRole('button', { name: '取り消す' }).click();
  await expect(page.getByRole('heading', { name: '作業中' })).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const raw = window.localStorage.getItem('tasmate:state:v1');
        if (raw === null) return null;
        const state = JSON.parse(raw) as {
          activeSession?: unknown;
          rewards?: unknown[];
          sessionHistory?: unknown[];
        };
        return {
          activeSession: state.activeSession === null,
          rewards: state.rewards?.length ?? -1,
          sessionHistory: state.sessionHistory?.length ?? -1,
        };
      }),
    )
    .toEqual({ activeSession: true, rewards: 0, sessionHistory: 0 });
});

