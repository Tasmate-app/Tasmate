import { expect, test } from '@playwright/test';
import { seedCompletedTutorial } from './helpers';

test.beforeEach(async ({ page }) => {
  await seedCompletedTutorial(page);
});

test('ホームに今週の進捗とクエストボードが並ぶ', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: '今週の進捗' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'クエスト選択' })).toBeVisible();
});

test('クエストボードで日付タブと日程未定を切り替えられる', async ({ page }) => {
  await page.goto('/');
  const dayTabs = page.getByRole('tablist', { name: '日付を選択' });
  await expect(dayTabs).toBeVisible();
  await expect(dayTabs.getByRole('tab')).toHaveCount(7);
  await expect(page.getByRole('checkbox', { name: '繰り返しを表示' })).not.toBeChecked();

  await page.getByRole('button', { name: /^日程未定/ }).click();
  await expect(page.getByText('日程未定のクエストはありません。')).toBeVisible();
});

test('予定日なしのクエストは日程未定タブに表示される', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  await page.getByLabel('クエスト名（必須）').fill('日程未定クエスト');
  await page.getByLabel('予定日').fill('');
  await page.getByRole('button', { name: 'クエストを追加' }).click();

  const board = page.locator('#quest-board');
  await expect(board.getByText('日程未定クエスト', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /^日程未定/ }).click();
  await expect(board.getByText('日程未定クエスト', { exact: true }).first()).toBeVisible();
});

test('ホームは狭い画面で横スクロールしない', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test('広い画面ではサイドバーがHUDを含む全高を占める', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const sidebar = await page.locator('.game-sidebar').boundingBox();
  const hud = await page.locator('.game-hud-bar').boundingBox();
  expect(sidebar).not.toBeNull();
  expect(hud).not.toBeNull();
  if (sidebar === null || hud === null) return;
  expect(sidebar.height).toBeGreaterThan(720);
  expect(sidebar.x + sidebar.width).toBeLessThanOrEqual(hud.x + 1);
});

const RESPONSIVE_VIEWPORTS = [
  { width: 320, height: 800 },
  { width: 390, height: 844 },
  { width: 1440, height: 900 },
] as const;

for (const viewport of RESPONSIVE_VIEWPORTS) {
  test(`${viewport.width}px でホームの文字が12px以上かつ横に溢れない`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();

    const smallText = await page.evaluate(() => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const offenders: string[] = [];
      let node = walker.nextNode();
      while (node !== null) {
        const text = node.textContent?.trim() ?? '';
        const parent = node.parentElement;
        if (text !== '' && parent !== null) {
          const size = Number.parseFloat(window.getComputedStyle(parent).fontSize);
          if (size < 12) {
            offenders.push(`${parent.tagName.toLowerCase()} ${size}px: ${text.slice(0, 24)}`);
          }
        }
        node = walker.nextNode();
      }
      return offenders;
    });
    expect(smallText).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    if (viewport.width >= 768) {
      const sidebar = await page.locator('.game-sidebar').boundingBox();
      const footer = await page.locator('.game-sidebar__footer').boundingBox();
      expect(sidebar).not.toBeNull();
      expect(footer).not.toBeNull();
      if (sidebar === null || footer === null) return;
      expect(footer.y + footer.height).toBeLessThanOrEqual(sidebar.y + sidebar.height + 1);
    }
  });
}
