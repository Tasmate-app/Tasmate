import { describe, expect, it } from 'vitest';
import type { OwnedFacility } from '@tasmate/types';
import {
  BALANCE,
  FACILITY_DEFINITIONS,
  createAppStore,
  currencyCapForFacilities,
  facilityMaxProductionUpgradeCost,
  initialAppState,
  normalizeAppState,
} from '../packages/core/src/index';

function createStoreWithCoins(coins: number) {
  const base = initialAppState();
  return createAppStore({
    initialState: {
      ...base,
      inventory: { ...base.inventory, currency: coins },
      itemInventory: { coin: coins },
    },
  });
}

function findFacility(store: ReturnType<typeof createAppStore>, definitionId: string) {
  return store.getState().facilities.find((facility) => facility.definitionId === definitionId);
}

describe('upgradeFacilityMaxProduction', () => {
  it('硬貨を消費して最大生産量レベルを上げ、通貨上限を引き上げる', () => {
    const store = createStoreWithCoins(1000);
    const cost = facilityMaxProductionUpgradeCost(1);

    expect(store.getState().upgradeFacilityMaxProduction('f-coin')).toBe(true);

    expect(findFacility(store, 'f-coin')).toMatchObject({
      level: 1,
      maxProductionLevel: 2,
    });
    expect(store.getState().itemInventory['coin']).toBe(1000 - cost);
    expect(store.getState().inventory.currency).toBe(1000 - cost);
    expect(currencyCapForFacilities(store.getState().facilities, FACILITY_DEFINITIONS)).toBe(
      BALANCE.maxCurrencyPerSession + BALANCE.currencyCapPerMaxProductionLevel,
    );
  });

  it('硬貨が足りない場合は失敗し、レベルも所持数も変更しない', () => {
    const store = createStoreWithCoins(facilityMaxProductionUpgradeCost(1) - 1);

    expect(store.getState().upgradeFacilityMaxProduction('f-coin')).toBe(false);

    expect(findFacility(store, 'f-coin')).toMatchObject({ maxProductionLevel: 1 });
    expect(store.getState().itemInventory['coin']).toBe(
      facilityMaxProductionUpgradeCost(1) - 1,
    );
  });

  it('通貨施設以外・未所持の施設は強化できない', () => {
    const store = createStoreWithCoins(1000);

    expect(store.getState().upgradeFacilityMaxProduction('f-star')).toBe(false);
    expect(store.getState().upgradeFacilityMaxProduction('unknown')).toBe(false);

    expect(findFacility(store, 'f-star')?.maxProductionLevel).toBe(1);
    expect(store.getState().itemInventory['coin']).toBe(1000);
  });

  it('古い保存データの施設には最大生産量Lv.1を補完し、不正値はLv.1に正規化する', () => {
    const base = initialAppState();
    const legacy = normalizeAppState({
      ...base,
      facilities: [
        { definitionId: 'f-coin', level: 1, enabled: true },
        { definitionId: 'f-star', level: 1, enabled: true, maxProductionLevel: Number.NaN },
        { definitionId: 'f-coin-2', level: 2, enabled: false, maxProductionLevel: 3 },
      ] as OwnedFacility[],
    });

    expect(legacy.facilities.map((facility) => facility.maxProductionLevel)).toEqual([1, 1, 3]);
  });
});
