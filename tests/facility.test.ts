import { describe, expect, it } from 'vitest';
import {
  calculateFacilityProduction,
  currencyCapForFacilities,
  facilityLevelFactor,
  facilityMaxProductionUpgradeCost,
  facilityProductionPerMinute,
  facilityUpgradeCost,
  formatFacilityProduction,
  normalizeMaxProductionLevel,
} from '../src/domain/facility';
import { BALANCE } from '../src/domain/constants';
import type { FacilityDefinition, OwnedFacility } from '../src/types/index';

const defs: FacilityDefinition[] = [
  {
    id: 'f-coin',
    name: 'コイン工房',
    type: 'currency',
    description: '',
    baseProductionPerMinute: 5,
  },
  {
    id: 'f-star',
    name: '星屑ハウス',
    type: 'material',
    description: '',
    baseProductionPerMinute: 0.4,
    materialId: 'shard_star',
  },
];

describe('calculateFacilityProduction', () => {
  it('作業時間に比例して通貨・素材を生産する', () => {
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: true },
      { definitionId: 'f-star', level: 1, enabled: true },
    ];
    const r = calculateFacilityProduction(10, owned, defs);
    expect(r.currency).toBe(50);
    expect(r.materials['shard_star']).toBe(4);
  });

  it('無効・不明施設は無視する', () => {
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: false },
      { definitionId: 'unknown', level: 9, enabled: true },
    ];
    const r = calculateFacilityProduction(10, owned, defs);
    expect(r).toEqual({ currency: 0, materials: {} });
  });

  it('レベルで生産量が増える', () => {
    const lv1: OwnedFacility[] = [{ definitionId: 'f-coin', level: 1, enabled: true }];
    const lv3: OwnedFacility[] = [{ definitionId: 'f-coin', level: 3, enabled: true }];
    const r1 = calculateFacilityProduction(10, lv1, defs);
    const r3 = calculateFacilityProduction(10, lv3, defs);
    expect(r3.currency).toBeGreaterThan(r1.currency);
  });

  it('0分では生産しない', () => {
    const owned: OwnedFacility[] = [{ definitionId: 'f-coin', level: 1, enabled: true }];
    expect(calculateFacilityProduction(0, owned, defs)).toEqual({ currency: 0, materials: {} });
  });
});

describe('facilityLevelFactor', () => {
  it('レベル1は等倍、レベル3は2倍になる', () => {
    expect(facilityLevelFactor(1)).toBe(1);
    expect(facilityLevelFactor(3)).toBe(2);
  });

  it('不正なレベルは1として扱う', () => {
    expect(facilityLevelFactor(0)).toBe(1);
    expect(facilityLevelFactor(Number.NaN)).toBe(1);
  });
});

describe('facilityProductionPerMinute', () => {
  it('現在のレベルに応じた生産量を返す', () => {
    expect(facilityProductionPerMinute(defs[0], 1)).toBe(5);
    expect(facilityProductionPerMinute(defs[0], 3)).toBe(10);
    expect(facilityProductionPerMinute(defs[1], 2)).toBeCloseTo(0.6);
  });
});

describe('formatFacilityProduction', () => {
  it('通貨・素材の現在の生産量を表示用文字列にする', () => {
    expect(formatFacilityProduction(defs[0], 1)).toBe('通貨 5/分');
    expect(formatFacilityProduction(defs[0], 3)).toBe('通貨 10/分');
    expect(formatFacilityProduction(defs[1], 2)).toBe('素材（星のかけら）0.6/分');
  });
});

describe('facilityUpgradeCost', () => {
  it('レベルに比例した正の費用を返す', () => {
    expect(facilityUpgradeCost(1)).toBeGreaterThan(0);
    expect(facilityUpgradeCost(3)).toBeGreaterThan(facilityUpgradeCost(1));
  });
});

describe('normalizeMaxProductionLevel', () => {
  it('未設定・不正値は1として扱う', () => {
    expect(normalizeMaxProductionLevel(undefined)).toBe(1);
    expect(normalizeMaxProductionLevel(0)).toBe(1);
    expect(normalizeMaxProductionLevel(-2)).toBe(1);
    expect(normalizeMaxProductionLevel(Number.NaN)).toBe(1);
  });

  it('1以上の整数に丸める', () => {
    expect(normalizeMaxProductionLevel(1)).toBe(1);
    expect(normalizeMaxProductionLevel(3)).toBe(3);
    expect(normalizeMaxProductionLevel(2.9)).toBe(2);
  });
});

describe('facilityMaxProductionUpgradeCost', () => {
  it('現在の最大生産量レベルに比例した費用を返す', () => {
    expect(facilityMaxProductionUpgradeCost(1)).toBe(BALANCE.facilityMaxProductionUpgradeCostPerLevel);
    expect(facilityMaxProductionUpgradeCost(2)).toBe(
      BALANCE.facilityMaxProductionUpgradeCostPerLevel * 2,
    );
    expect(facilityMaxProductionUpgradeCost(undefined)).toBe(
      facilityMaxProductionUpgradeCost(1),
    );
  });
});

describe('currencyCapForFacilities', () => {
  it('最大生産量レベル未設定・不正値では基礎上限のまま', () => {
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: true },
      { definitionId: 'f-coin', level: 1, enabled: true, maxProductionLevel: Number.NaN },
    ];
    for (const facility of owned) {
      expect(currencyCapForFacilities([facility], defs)).toBe(BALANCE.maxCurrencyPerSession);
    }
  });

  it('通貨施設の最大生産量レベル1につき上限が増える', () => {
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: true, maxProductionLevel: 3 },
      { definitionId: 'f-star', level: 1, enabled: true, maxProductionLevel: 5 },
    ];
    expect(currencyCapForFacilities(owned, defs)).toBe(
      BALANCE.maxCurrencyPerSession + 2 * BALANCE.currencyCapPerMaxProductionLevel,
    );
  });

  it('稼働停止中でも最大生産量レベルによる上限は維持される', () => {
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: false, maxProductionLevel: 2 },
    ];
    expect(currencyCapForFacilities(owned, defs)).toBe(
      BALANCE.maxCurrencyPerSession + BALANCE.currencyCapPerMaxProductionLevel,
    );
  });

  it('複数の通貨施設は加算し、不明な施設は無視する', () => {
    const multiDefs: FacilityDefinition[] = [
      ...defs,
      { ...defs[0], id: 'f-coin-2', name: 'コイン工房2' },
    ];
    const owned: OwnedFacility[] = [
      { definitionId: 'f-coin', level: 1, enabled: true, maxProductionLevel: 2 },
      { definitionId: 'f-coin-2', level: 1, enabled: true, maxProductionLevel: 2 },
      { definitionId: 'unknown', level: 1, enabled: true, maxProductionLevel: 9 },
    ];
    expect(currencyCapForFacilities(owned, multiDefs)).toBe(
      BALANCE.maxCurrencyPerSession + 2 * BALANCE.currencyCapPerMaxProductionLevel,
    );
  });
});
