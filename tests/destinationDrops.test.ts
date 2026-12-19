import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '@tasmate/types';
import {
  CHARACTER_MATERIAL_IDS,
  DESTINATIONS,
  characterMaterialDefinitions,
  createAppStore,
  initialAppState,
  pickCharacterMaterialStack,
} from '../packages/core/src/index';

const TASK: Task = {
  id: 'task-destination-drop',
  title: '数学の演習問題',
  description: '応用問題を10問解く',
  category: '勉強',
  subject: '数学',
  estimatedMinutes: 25,
  scheduledDate: '2026-12-19',
  status: 'planned',
  createdAt: '2026-12-19T00:00:00.000Z',
  updatedAt: '2026-12-19T00:00:00.000Z',
};

function runSessionWithDrop(destinationId: string, assignedCharacterIds: string[]) {
  const store = createAppStore({
    initialState: { ...initialAppState(), tasks: [TASK], activeSession: null },
  });
  store.getState().startSession(TASK.id, destinationId, assignedCharacterIds);
  store.setState((state) => ({
    activeSession:
      state.activeSession === null
        ? null
        : { ...state.activeSession, accumulatedSeconds: 25 * 60 },
  }));
  store.getState().finishSession();
  return store;
}

describe('派遣先ごとのキャラクター専用素材ドロップ', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('派遣先に対応するキャラクターの専用素材をドロップする', () => {
    const store = runSessionWithDrop('d-ruins', ['c-hinata']);
    const reward = store.getState().taskRewards[0];

    expect(reward?.roll.targetCharacterId).toBe('c-luna');
    expect(reward?.materials).toEqual([{ itemId: 'moon_flower', quantity: 1 }]);
    expect(store.getState().itemInventory['moon_flower']).toBe(1);
  });

  it('派遣メンバーの先頭ではなく派遣先で抽選対象が決まる', () => {
    const store = runSessionWithDrop('d-hills', ['c-luna']);
    const reward = store.getState().taskRewards[0];

    expect(reward?.roll.targetCharacterId).toBe('c-hinata');
    expect(reward?.materials).toEqual([{ itemId: 'sun_feather', quantity: 1 }]);
  });

  it('未所持のアステル素材も星降る原野でドロップする', () => {
    const store = runSessionWithDrop('d-plains', ['c-hinata']);
    const reward = store.getState().taskRewards[0];

    expect(store.getState().characters.some((c) => c.definitionId === 'c-aster')).toBe(false);
    expect(reward?.roll.targetCharacterId).toBe('c-aster');
    expect(reward?.materials).toEqual([{ itemId: 'arcane_gear', quantity: 1 }]);
    expect(store.getState().itemInventory['arcane_gear']).toBe(1);
  });

  it('未知の派遣先では従来どおり先頭キャラクターへフォールバックする', () => {
    const store = runSessionWithDrop('d-unknown', ['c-luna']);
    const reward = store.getState().taskRewards[0];

    expect(reward?.roll.targetCharacterId).toBe('c-luna');
    expect(reward?.materials).toEqual([{ itemId: 'moon_flower', quantity: 1 }]);
  });

  it('素材選択乱数が0.5以上なら2種類目の素材を選ぶ', () => {
    expect(pickCharacterMaterialStack('c-luna', 0)).toEqual({
      itemId: 'moon_flower',
      quantity: 1,
    });
    expect(pickCharacterMaterialStack('c-luna', 0.5)).toEqual({
      itemId: 'mystic_ink',
      quantity: 1,
    });
  });

  it('すべての派遣先で専用素材を持つキャラクターが設定されている', () => {
    for (const destination of DESTINATIONS) {
      const characterId = destination.materialCharacterId;
      expect(characterId).toBeDefined();
      if (characterId === undefined) continue;
      expect(CHARACTER_MATERIAL_IDS[characterId]).toBeDefined();
      expect(characterMaterialDefinitions(characterId).length).toBeGreaterThan(0);
    }
  });
});
