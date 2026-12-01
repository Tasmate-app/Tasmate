import { describe, expect, it } from 'vitest';
import {
  STARDUST_SYNTHESIS_RECIPE,
  createAppStore,
  initialAppState,
  planStardustSynthesis,
  stardustSynthesisRecipe,
} from '../packages/core/src/index';

describe('星屑の合成レシピ', () => {
  it('星のかけら10個から星屑1個を作る', () => {
    expect(STARDUST_SYNTHESIS_RECIPE).toEqual({
      shardItemId: 'shard_star',
      shardQuantity: 10,
      stardustItemId: 'stardust',
      stardustQuantity: 1,
    });

    expect(stardustSynthesisRecipe().items).toEqual([{ itemId: 'shard_star', quantity: 10 }]);
  });

  it('星のかけらが足りない場合は不足数を返す', () => {
    const plan = planStardustSynthesis({ shard_star: 9 });
    expect(plan.canSynthesize).toBe(false);
    expect(plan.missing).toEqual([{ itemId: 'shard_star', required: 10, owned: 9 }]);
  });

  it('星のかけらが10個ちょうどなら合成できる', () => {
    const plan = planStardustSynthesis({ shard_star: 10 });
    expect(plan.canSynthesize).toBe(true);
    expect(plan.missing).toEqual([]);
  });
});

describe('ストアの星屑合成', () => {
  it('成功時に星のかけら10個を消費して星屑を1個追加する', () => {
    const store = createAppStore({
      storage: null,
      initialState: {
        ...initialAppState(),
        itemInventory: { shard_star: 10 },
      },
    });

    expect(store.getState().synthesizeStardust()).toBe(true);

    const state = store.getState();
    expect(state.itemInventory).toEqual({ stardust: 1 });
    expect(state.inventory.materials.shard_star).toBe(0);

    const history = state.itemHistory.filter((entry) => entry.reason === 'synthesis');
    expect(history.map((entry) => [entry.itemId, entry.delta])).toEqual([
      ['shard_star', -10],
      ['stardust', 1],
    ]);
  });

  it('星のかけらが足りない場合は素材を消費せず、星屑も追加しない', () => {
    const store = createAppStore({
      storage: null,
      initialState: {
        ...initialAppState(),
        itemInventory: { shard_star: 9 },
      },
    });

    expect(store.getState().synthesizeStardust()).toBe(false);

    const state = store.getState();
    expect(state.itemInventory).toEqual({ shard_star: 9 });
    expect(state.itemHistory).toEqual([]);
  });
});
