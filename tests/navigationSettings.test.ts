import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NAVIGATION_ITEMS,
  MOBILE_NAV_ITEM_IDS,
  PINNED_MOBILE_NAV_ITEM_ID,
  PRIMARY_MOBILE_NAV_LIMIT,
  createDefaultNavigationItems,
  moveNavigationItem,
  normalizeNavigationItems,
  primaryNavigationItems,
  setNavigationItemVisible,
  visibleNavigationItems,
} from '@tasmate/core';

describe('モバイルサイドバーの設定ロジック', () => {
  it('既定では9項目すべてを既定順で表示する', () => {
    const items = createDefaultNavigationItems();
    expect(items.map((item) => item.id)).toEqual([...MOBILE_NAV_ITEM_IDS]);
    expect(items.every((item) => item.visible)).toBe(true);
    expect(createDefaultNavigationItems()).not.toBe(DEFAULT_NAVIGATION_ITEMS);
  });

  it('未保存・不正な設定は既定値へ補完する', () => {
    expect(normalizeNavigationItems(undefined)).toEqual(createDefaultNavigationItems());
    expect(normalizeNavigationItems('invalid')).toEqual(createDefaultNavigationItems());
    expect(normalizeNavigationItems([])).toEqual(createDefaultNavigationItems());
  });

  it('未知のIDと重複を除去し、欠損項目を補完する', () => {
    const normalized = normalizeNavigationItems([
      { id: 'inventory', visible: false },
      { id: 'unknown', visible: true },
      { id: 'inventory', visible: true },
      null,
    ]);

    expect(normalized.map((item) => item.id)).toEqual([
      'inventory',
      'home',
      'history',
      'plan',
      'base',
      'character',
      'facilities',
      'shop',
      'synthesis',
    ]);
    expect(normalized.find((item) => item.id === 'inventory')?.visible).toBe(false);
  });

  it('旧sortie設定をhomeへ移行する', () => {
    const normalized = normalizeNavigationItems([
      { id: 'sortie', visible: true },
      { id: 'history', visible: false },
    ]);

    expect(normalized.map((item) => item.id)[0]).toBe('home');
    expect(normalized.find((item) => item.id === 'history')?.visible).toBe(false);
    expect(normalized.some((item) => (item.id as string) === 'sortie')).toBe(false);
  });

  it('ホームは非表示にできず、正規化でも表示へ戻す', () => {
    expect(
      setNavigationItemVisible(createDefaultNavigationItems(), PINNED_MOBILE_NAV_ITEM_ID, false),
    ).toEqual(createDefaultNavigationItems());

    const normalized = normalizeNavigationItems([
      { id: PINNED_MOBILE_NAV_ITEM_ID, visible: false },
      { id: 'history', visible: false },
    ]);
    expect(normalized.find((item) => item.id === PINNED_MOBILE_NAV_ITEM_ID)?.visible).toBe(true);
    expect(normalized.find((item) => item.id === 'history')?.visible).toBe(false);
  });

  it('表示項目だけを元の順序で取り出す', () => {
    const items = normalizeNavigationItems([
      { id: 'character', visible: true },
      { id: 'home', visible: true },
      { id: 'history', visible: false },
      { id: 'base', visible: false },
      { id: 'inventory', visible: true },
    ]);
    expect(visibleNavigationItems(items).map((item) => item.id)).toEqual([
      'character',
      'home',
      'inventory',
      'plan',
      'facilities',
      'shop',
      'synthesis',
    ]);
  });

  it('下部ナビには表示中の項目を保存順で最大4件だけ並べる', () => {
    expect(PRIMARY_MOBILE_NAV_LIMIT).toBe(4);
    expect(primaryNavigationItems(createDefaultNavigationItems()).map((item) => item.id)).toEqual([
      'home',
      'history',
      'plan',
      'base',
    ]);

    const reordered = normalizeNavigationItems([
      { id: 'character', visible: true },
      { id: 'home', visible: true },
      { id: 'history', visible: false },
      { id: 'plan', visible: true },
      { id: 'base', visible: true },
      { id: 'inventory', visible: true },
    ]);
    expect(primaryNavigationItems(reordered).map((item) => item.id)).toEqual([
      'character',
      'home',
      'plan',
      'base',
    ]);
  });

  it('表示項目が4件未満なら表示中の全項目を下部ナビに並べる', () => {
    const sparse = normalizeNavigationItems([
      { id: 'home', visible: true },
      { id: 'history', visible: false },
      { id: 'plan', visible: false },
      { id: 'base', visible: true },
      { id: 'character', visible: false },
      { id: 'facilities', visible: false },
      { id: 'inventory', visible: false },
      { id: 'shop', visible: false },
      { id: 'synthesis', visible: false },
    ]);
    expect(primaryNavigationItems(sparse).map((item) => item.id)).toEqual(['home', 'base']);
  });

  it('上下に並べ替え、端では順序を変えない', () => {
    const items = createDefaultNavigationItems();
    expect(moveNavigationItem(items, 'inventory', 'up').map((item) => item.id)).toEqual([
      'home',
      'history',
      'plan',
      'base',
      'character',
      'inventory',
      'facilities',
      'shop',
      'synthesis',
    ]);
    expect(moveNavigationItem(items, 'history', 'up').map((item) => item.id)).toEqual([
      'history',
      'home',
      'plan',
      'base',
      'character',
      'facilities',
      'inventory',
      'shop',
      'synthesis',
    ]);
    expect(moveNavigationItem(items, 'home', 'up')).toEqual(items);
    expect(moveNavigationItem(items, 'synthesis', 'down')).toEqual(items);
  });
});