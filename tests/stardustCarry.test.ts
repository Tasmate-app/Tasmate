import { describe, expect, it, vi } from 'vitest';
import { normalizeAppState, type AppState } from '../packages/core/src/appState';

vi.mock('../packages/core/src/rewards/rewardConfig', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../packages/core/src/rewards/rewardConfig')>();
  return {
    ...actual,
    TASK_REWARD_CONFIG: {
      ...actual.TASK_REWARD_CONFIG,
      stardustMinutesPerUnit: 7,
    },
  };
});

function makeState(stardustCarry: unknown): AppState {
  return {
    version: 1,
    tasks: [],
    sessionHistory: [],
    inventory: { currency: 0, materials: {} },
    characters: [],
    facilities: [],
    rewards: [],
    appliedRewardSessionIds: [],
    stardustCarry,
  } as unknown as AppState;
}

describe('星屑の繰り越し正規化', () => {
  it('報酬設定の単位で端数を正規化する', () => {
    const normalized = normalizeAppState(makeState(23), new Date(2026, 9, 23, 12));
    expect(normalized.stardustCarry).toBe(2);
  });

  it('単位の倍数は0に正規化する', () => {
    const normalized = normalizeAppState(makeState(21), new Date(2026, 9, 23, 12));
    expect(normalized.stardustCarry).toBe(0);
  });

  it('負数・非数は0に正規化する', () => {
    expect(normalizeAppState(makeState(-3)).stardustCarry).toBe(0);
    expect(normalizeAppState(makeState(Number.NaN)).stardustCarry).toBe(0);
  });
});
