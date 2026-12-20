import { describe, expect, it } from 'vitest';
import { finalizeReward, levelUpCost, proposeReward } from '../src/domain/reward';
import { computeSessionReward } from '../src/services/rewardService';
import { BALANCE } from '../src/domain/constants';
import type { Task, WorkOutcomeInput, WorkSession } from '../src/types/index';

function makeInput(overrides: Partial<WorkOutcomeInput> = {}): WorkOutcomeInput {
  return {
    workMinutes: 25,
    characters: [{ definitionId: 'c-sun', level: 1, experience: 0 }],
    characterDefinitions: [
      { id: 'c-sun', name: 'ヒナタ', attribute: 'sun', baseEfficiency: 1.0, description: '' },
    ],
    destination: {
      id: 'd-hills',
      name: '朝日の丘',
      description: '',
      availableMaterials: { shard_sun: 1 },
      baseEfficiency: 1.0,
      recommendedAttributes: ['sun'],
    },
    facilities: [{ definitionId: 'f-coin', level: 1, enabled: true }],
    facilityDefinitions: [
      {
        id: 'f-coin',
        name: 'コイン工房',
        type: 'currency',
        description: '',
        baseProductionPerMinute: 5,
      },
    ],
    completed: true,
    ...overrides,
  };
}

describe('proposeReward', () => {
  it('作業時間に応じて通貨・素材・経験値を得られる', () => {
    const { bundle } = proposeReward(makeInput());
    expect(bundle.currency).toBeGreaterThan(0);
    expect(bundle.experience).toBeGreaterThan(0);
    expect(bundle.materials['shard_sun']).toBeGreaterThan(0);
  });

  it('中断時は報酬が減るが0にはならない（短時間でもなければ）', () => {
    const done = proposeReward(makeInput({ completed: true }));
    const interrupted = proposeReward(makeInput({ completed: false }));
    expect(interrupted.bundle.currency).toBeLessThanOrEqual(done.bundle.currency);
    expect(interrupted.bundle.currency).toBeGreaterThan(0);
  });

  it('上限でクランプされる', () => {
    const { bundle } = proposeReward(makeInput({ workMinutes: 10_000 }));
    expect(bundle.currency).toBeLessThanOrEqual(BALANCE.maxCurrencyPerSession);
    for (const v of Object.values(bundle.materials)) {
      expect(v ?? 0).toBeLessThanOrEqual(BALANCE.maxMaterialPerSession);
    }
  });

  it('通貨施設の最大生産量レベルで1セッションの通貨上限が上がる', () => {
    const base = proposeReward(makeInput({ workMinutes: 10_000 }));
    expect(base.bundle.currency).toBe(BALANCE.maxCurrencyPerSession);

    const upgraded = proposeReward(
      makeInput({
        workMinutes: 10_000,
        facilities: [
          { definitionId: 'f-coin', level: 1, enabled: true, maxProductionLevel: 2 },
        ],
      }),
    );
    expect(upgraded.bundle.currency).toBe(
      BALANCE.maxCurrencyPerSession + BALANCE.currencyCapPerMaxProductionLevel,
    );
  });

  it('0分では通貨・経験値が0になる', () => {
    const { bundle } = proposeReward(makeInput({ workMinutes: 0 }));
    expect(bundle.currency).toBe(0);
    expect(bundle.experience).toBe(0);
  });

  it('中断時の施設生産素材に報酬係数を二重適用しない', () => {
    const { bundle } = proposeReward(
      makeInput({
        workMinutes: 25,
        characters: [],
        facilities: [{ definitionId: 'f-star', level: 1, enabled: true }],
        facilityDefinitions: [
          {
            id: 'f-star',
            name: '星屑ハウス',
            type: 'material',
            description: '',
            baseProductionPerMinute: 0.4,
            materialId: 'shard_star',
          },
        ],
        completed: false,
      }),
    );

    expect(bundle.materials['shard_star']).toBe(5);
  });

  it('派遣したキャラクターだけが素材収集に影響する', () => {
    const characterDefinitions = [
      { id: 'c-sun', name: 'ヒナタ', attribute: 'sun' as const, baseEfficiency: 1.0, description: '' },
      { id: 'c-moon', name: 'ルナ', attribute: 'moon' as const, baseEfficiency: 5.0, description: '' },
    ];
    const characters = [
      { definitionId: 'c-sun', level: 1, experience: 0 },
      { definitionId: 'c-moon', level: 1, experience: 0 },
    ];

    const onlySun = proposeReward(
      makeInput({
        characters: [characters[0]],
        characterDefinitions,
        assignedCharacterIds: ['c-sun'],
      }),
    );
    const sunAssignedAmongAll = proposeReward(
      makeInput({ characters, characterDefinitions, assignedCharacterIds: ['c-sun'] }),
    );

    expect(sunAssignedAmongAll.bundle.materials).toEqual(onlySun.bundle.materials);
  });
});

describe('computeSessionReward', () => {
  it('セッションに派遣したキャラクターだけを収集計算へ渡す', () => {
    const baseSession: WorkSession = {
      id: 'session-1',
      taskId: 'task-1',
      startedAt: '2026-10-19T00:00:00.000Z',
      accumulatedSeconds: 25 * 60,
      state: 'idle',
      result: 'completed',
      destinationId: 'd-hills',
      assignedCharacterIds: ['c-hinata'],
    };
    const characters = [
      { definitionId: 'c-hinata', level: 1, experience: 0 },
      { definitionId: 'c-aster', level: 1, experience: 0 },
    ];
    const args = {
      session: baseSession,
      task: undefined,
      facilities: [],
      elapsedSec: 25 * 60,
      nowIso: '2026-10-19T00:25:00.000Z',
      rewardMultiplier: 1,
    };

    const allOwned = computeSessionReward({ ...args, characters });
    const onlyAssigned = computeSessionReward({ ...args, characters: [characters[0]] });

    expect(allOwned.finalReward.materials).toEqual(onlyAssigned.finalReward.materials);
  });

  it('ルーティン予定はセッション報酬を0.5倍にする', () => {
    const session: WorkSession = {
      id: 'session-routine',
      taskId: 'task-routine',
      startedAt: '2026-10-19T00:00:00.000Z',
      accumulatedSeconds: 25 * 60,
      state: 'idle',
      result: 'completed',
      destinationId: 'd-hills',
      assignedCharacterIds: ['c-hinata'],
    };
    const task: Task = {
      id: 'task-routine',
      title: 'ルーティン',
      description: '',
      category: '勉強',
      estimatedMinutes: 25,
      status: 'completed',
      createdAt: '2026-10-19T00:00:00.000Z',
      updatedAt: '2026-10-19T00:25:00.000Z',
    };
    const args = {
      session,
      characters: [{ definitionId: 'c-hinata', level: 1, experience: 0 }],
      facilities: [],
      elapsedSec: 25 * 60,
      nowIso: '2026-10-19T00:25:00.000Z',
      rewardMultiplier: 1,
    };

    const normal = computeSessionReward({ ...args, task });
    const routine = computeSessionReward({ ...args, task: { ...task, isRoutine: true } });

    expect(routine.routineRewardFactor).toBe(0.5);
    expect(routine.reason).toContain('ルーティン報酬');
    expect(routine.finalReward.currency).toBe(Math.floor(normal.finalReward.currency * 0.5));
    expect(routine.finalReward.experience).toBe(Math.floor(normal.finalReward.experience * 0.5));
    for (const id of Object.keys(normal.finalReward.materials) as Array<
      keyof typeof normal.finalReward.materials
    >) {
      expect(routine.finalReward.materials[id]).toBe(
        Math.floor((normal.finalReward.materials[id] ?? 0) * 0.5),
      );
    }
  });

  it('最大生産量レベルに応じた通貨上限で確定する', () => {
    const session: WorkSession = {
      id: 'session-max-production',
      taskId: 'task-max-production',
      startedAt: '2026-10-19T00:00:00.000Z',
      accumulatedSeconds: 10_000 * 60,
      state: 'idle',
      result: 'completed',
      destinationId: 'd-hills',
      assignedCharacterIds: ['c-hinata'],
    };

    const record = computeSessionReward({
      session,
      task: undefined,
      characters: [{ definitionId: 'c-hinata', level: 1, experience: 0 }],
      facilities: [
        { definitionId: 'f-coin', level: 1, enabled: true, maxProductionLevel: 2 },
      ],
      elapsedSec: 10_000 * 60,
      nowIso: '2026-10-19T00:00:00.000Z',
      rewardMultiplier: 1,
    });

    expect(record.finalReward.currency).toBe(
      BALANCE.maxCurrencyPerSession + BALANCE.currencyCapPerMaxProductionLevel,
    );
  });
});

describe('finalizeReward', () => {
  it('未知アイテムを除去し範囲を検証する', () => {
    const fixed = finalizeReward({
      currency: 999_999,
      // @ts-expect-error テスト用に不正データを混入
      materials: { shard_sun: 5, unknown_item: 99, shard_moon: -3 },
      experience: 42,
    });
    expect(fixed.currency).toBe(BALANCE.maxCurrencyPerSession);
    expect(fixed.materials['shard_sun']).toBe(5);
    expect('unknown_item' in fixed.materials).toBe(false);
    expect('shard_moon' in fixed.materials).toBe(false);
    expect(fixed.experience).toBe(42);
  });

  it('NaN・負数は0に正規化する', () => {
    const fixed = finalizeReward({ currency: Number.NaN, materials: {}, experience: -10 });
    expect(fixed.currency).toBe(0);
    expect(fixed.experience).toBe(0);
  });

  it('指定した通貨上限でクランプする', () => {
    const cap = BALANCE.maxCurrencyPerSession + BALANCE.currencyCapPerMaxProductionLevel;
    const fixed = finalizeReward({ currency: 999_999, materials: {}, experience: 0 }, cap);
    expect(fixed.currency).toBe(cap);
  });

  it('不正な通貨上限は既定の上限にフォールバックする', () => {
    const fixed = finalizeReward(
      { currency: 999_999, materials: {}, experience: 0 },
      Number.NaN,
    );
    expect(fixed.currency).toBe(BALANCE.maxCurrencyPerSession);
  });
});

describe('levelUpCost', () => {
  it('レベルに応じて費用が増える', () => {
    expect(levelUpCost(2)).toBeGreaterThan(levelUpCost(1));
  });
});
