import { expect, test, type Page } from '@playwright/test';
import { seedCompletedTutorial } from './helpers';

test.beforeEach(async ({ page }) => {
  await seedCompletedTutorial(page);
});

async function createQuest(
  page: Page,
  title: string,
  options: { stopwatch?: boolean } = {},
): Promise<void> {
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  const dialog = page.getByRole('dialog', { name: '新しいクエストを作成' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('クエスト名（必須）').fill(title);
  if (options.stopwatch === true) {
    await dialog.getByRole('button', { name: 'ストップウォッチ', exact: true }).click();
  }
  await dialog.getByRole('button', { name: 'クエストを追加', exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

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
  await expect(page.getByRole('checkbox', { name: '繰り返しを表示' })).toBeChecked();

  await page.getByRole('button', { name: /^日程未定/ }).click();
  await expect(page.getByText('日程未定のクエストはありません。')).toBeVisible();
});

test('予定日なしのクエストは日程未定タブに表示される', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '新しいクエストを作成' }).click();
  await page.getByLabel('クエスト名（必須）').fill('日程未定クエスト');
  await page.getByLabel('予定日').fill('');
  await page.getByRole('button', { name: 'クエストを追加', exact: true }).click();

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

test('390×844でクエスト選択後も開始ボタンが画面内の固定バーから操作できる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await createQuest(page, 'モバイル確認クエスト');

  const bar = page.locator('.sortie-cta-bar');
  await expect(bar).toBeVisible();
  await expect(bar.locator('.sortie-cta-bar__title')).toHaveText('モバイル確認クエスト');

  const start = bar.getByRole('button', { name: '出撃（作業開始）' });
  await expect(start).toBeVisible();
  await expect(start).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: '出撃（作業開始）' })).toHaveCount(1);

  const startBox = await start.boundingBox();
  expect(startBox).not.toBeNull();
  if (startBox === null) return;
  expect(startBox.height).toBeGreaterThanOrEqual(44);

  await page.locator('.game-screen').evaluate((element) => {
    element.scrollTop = 320;
  });
  await expect(bar).toBeInViewport({ ratio: 1 });
  await expect(start).toBeInViewport({ ratio: 1 });

  await start.click();
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();
});

test('モバイルの固定バーは選択したクエストに追従する', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await createQuest(page, 'アルファ');
  await createQuest(page, 'ベータ');

  const title = page.locator('.sortie-cta-bar__title');
  await page.locator('.quest__select').filter({ hasText: 'アルファ' }).click();
  await expect(title).toHaveText('アルファ');

  await page.locator('.quest__select').filter({ hasText: 'ベータ' }).click();
  await expect(title).toHaveText('ベータ');
});

test('320px幅でも固定バーの開始ボタンが画面内に収まり横に溢れない', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await createQuest(
    page,
    'とても長いクエスト名でも開始ボタンが画面外に出ないことを確認するための長いタイトル',
  );

  const bar = page.locator('.sortie-cta-bar');
  const title = bar.locator('.sortie-cta-bar__title');
  await expect(bar).toBeVisible();
  await expect(title).toHaveCSS('text-overflow', 'ellipsis');
  expect(await title.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);

  const start = bar.getByRole('button', { name: '出撃（作業開始）' });
  await expect(start).toBeInViewport({ ratio: 1 });
  const barBox = await bar.boundingBox();
  const startBox = await start.boundingBox();
  expect(barBox).not.toBeNull();
  expect(startBox).not.toBeNull();
  if (barBox === null || startBox === null) return;
  expect(barBox.x).toBeGreaterThanOrEqual(0);
  expect(barBox.x + barBox.width).toBeLessThanOrEqual(320);
  expect(barBox.y + barBox.height).toBeLessThanOrEqual(800);
  expect(startBox.width).toBeGreaterThanOrEqual(44);
  expect(startBox.height).toBeGreaterThanOrEqual(44);

  await createQuest(page, 'ストップウォッチ確認', { stopwatch: true });
  await page.locator('.quest__select').filter({ hasText: 'ストップウォッチ確認' }).click();
  const stopwatchStart = bar.getByRole('button', { name: '計測を開始' });
  await expect(stopwatchStart).toBeVisible();
  await expect(stopwatchStart).toBeInViewport({ ratio: 1 });
  const stopwatchBox = await stopwatchStart.boundingBox();
  expect(stopwatchBox).not.toBeNull();
  if (stopwatchBox !== null) {
    expect(stopwatchBox.x).toBeGreaterThanOrEqual(0);
    expect(stopwatchBox.x + stopwatchBox.width).toBeLessThanOrEqual(320);
    expect(stopwatchBox.height).toBeGreaterThanOrEqual(44);
  }

  for (const overflow of await page.evaluate(() => {
    const screen = document.querySelector<HTMLElement>('.game-screen');
    return [
      document.documentElement.scrollWidth - document.documentElement.clientWidth,
      screen === null ? 0 : screen.scrollWidth - screen.clientWidth,
    ];
  })) {
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test('390×844でキーボード操作から選択後に固定バーの開始ボタンへ到達できる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await createQuest(page, 'キーボード開始クエスト');

  const quest = page.locator('.quest__select').filter({ hasText: 'キーボード開始クエスト' });
  await quest.focus();
  await page.keyboard.press('Enter');
  await expect(quest).toHaveAttribute('aria-pressed', 'true');

  const start = page
    .locator('.sortie-cta-bar')
    .getByRole('button', { name: '出撃（作業開始）' });
  for (let index = 0; index < 16; index += 1) {
    if (await start.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(start).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();
});

test('1024px以上では固定バーを隠して2カラムの出撃準備カードから開始できる', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto('/');
  await createQuest(page, 'デスクトップ確認クエスト');

  await expect(page.locator('.sortie-cta-bar')).toBeHidden();
  const start = page.getByRole('button', { name: '出撃（作業開始）' });
  await expect(start).toHaveCount(1);
  await expect(start).toBeVisible();
  await start.scrollIntoViewIfNeeded();
  await expect(start).toBeInViewport({ ratio: 1 });

  const cards = page.locator('#quest-board > .card');
  await expect(cards).toHaveCount(2);
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  if (first === null || second === null) return;
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(2);
  expect(first.x + first.width).toBeLessThanOrEqual(second.x + 1);

  await start.click();
  await expect(page.getByRole('heading', { name: '作業中' })).toBeVisible();
});

