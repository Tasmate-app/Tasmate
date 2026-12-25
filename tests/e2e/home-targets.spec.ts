import { expect, test, type Locator } from '@playwright/test';
import { seedCompletedTutorial } from './helpers';

const INTERACTIVE_SELECTOR =
  'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="switch"]';

async function boxOf(locator: Locator): Promise<{ width: number; height: number }> {
  const box = await locator.boundingBox();
  expect(box, '対象要素が表示されている必要があります').not.toBeNull();
  return { width: box?.width ?? 0, height: box?.height ?? 0 };
}

test.beforeEach(async ({ page }) => {
  await seedCompletedTutorial(page);
});

test('ホームの操作要素は24px以上で、主要操作は44px以上ある', async ({ page }) => {
  for (const viewport of [
    { width: 320, height: 800 },
    { width: 375, height: 800 },
    { width: 420, height: 800 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'ホーム', level: 1 })).toBeVisible();

    const undersized = await page.evaluate((selector) => {
      const elements = Array.from(
        document.querySelectorAll(`.game-hud-bar ${selector}, .game-main ${selector}`),
      );
      return elements.flatMap((element) => {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        if (
          rect.width === 0 ||
          rect.height === 0 ||
          style.visibility === 'hidden' ||
          style.display === 'none'
        ) {
          return [];
        }
        if (rect.width >= 24 && rect.height >= 24) return [];
        return [
          {
            tag: element.tagName.toLowerCase(),
            className: element.className,
            width: Math.round(rect.width * 10) / 10,
            height: Math.round(rect.height * 10) / 10,
          },
        ];
      });
    }, INTERACTIVE_SELECTOR);
    expect(undersized, `${viewport.width}px幅で24px未満の操作要素があります`).toEqual([]);

    const majorSelectors = [
      '.game-hud__settings',
      '.game-brand',
      '.home-overview__link',
      '.quest-board__weeknav .btn',
      '.quest-board__day',
      '.quest-board__unscheduled',
      '.quest-board__toggle',
    ];
    if (viewport.width < 768) majorSelectors.push('.game-hud__menu');

    for (const selector of majorSelectors) {
      const locators = page.locator(selector);
      const count = await locators.count();
      expect(count, `${selector} が存在する必要があります`).toBeGreaterThan(0);
      for (let index = 0; index < count; index += 1) {
        const locator = locators.nth(index);
        if (!(await locator.isVisible())) continue;
        const { width, height } = await boxOf(locator);
        expect(width, `${viewport.width}px ${selector}[${index}]の幅`).toBeGreaterThanOrEqual(44);
        expect(height, `${viewport.width}px ${selector}[${index}]の高さ`).toBeGreaterThanOrEqual(
          44,
        );
      }
    }
  }
});

test('320px幅では日付タブが4列＋3列に並び、すべて操作できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');

  const dayTabs = page.getByRole('tablist', { name: '日付を選択' }).getByRole('tab');
  await expect(dayTabs).toHaveCount(7);

  const boxes = [];
  for (let index = 0; index < 7; index += 1) {
    const box = await dayTabs.nth(index).boundingBox();
    expect(box).not.toBeNull();
    if (box === null) continue;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    boxes.push(box);
  }

  expect(new Set(boxes.slice(0, 4).map((box) => Math.round(box.y))).size).toBe(1);
  expect(new Set(boxes.slice(4).map((box) => Math.round(box.y))).size).toBe(1);
  expect(Math.round(boxes[4].y)).toBeGreaterThan(Math.round(boxes[0].y));

  await dayTabs.nth(6).click();
  await expect(dayTabs.nth(6)).toHaveAttribute('aria-selected', 'true');
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
});

test('チュートリアルの閉じるボタンは44px以上ある', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'チュートリアルを見る' }).click();

  const closeButton = page.getByRole('button', { name: 'チュートリアルを閉じる' });
  await expect(closeButton).toBeVisible();
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined))),
  );
  const { width, height } = await boxOf(closeButton);
  expect(width).toBeGreaterThanOrEqual(44);
  expect(height).toBeGreaterThanOrEqual(44);
});
