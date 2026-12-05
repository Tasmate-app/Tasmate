// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  HISTORY_CHUNK_VERSION,
  HISTORY_MANIFEST_KEY,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  historyChunkKey,
  initialAppState,
  serializeHistoryManifest,
} from '@tasmate/core';
import type { RewardRecord, WorkSession } from '@tasmate/types';
import {
  clearAppState,
  didLastAppStateLoadFail,
  loadAppState,
  saveAppState,
} from '../src/services/storage';

function makeSession(id: string, startedAt: Date): WorkSession {
  return {
    id,
    taskId: `task-${id}`,
    startedAt: startedAt.toISOString(),
    firstStartedAt: startedAt.toISOString(),
    endedAt: new Date(startedAt.getTime() + 25 * 60 * 1000).toISOString(),
    accumulatedSeconds: 0,
    state: 'idle',
    result: 'completed',
    destinationId: 'room',
    assignedCharacterIds: ['c-hinata'],
    taskTitleSnapshot: `作業 ${id}`,
  };
}

function makeReward(id: string, createdAt: Date): RewardRecord {
  return {
    id,
    workSessionId: `session-${id}`,
    inputSummary: 'summary',
    proposedReward: { currency: 10, experience: 1, materials: {} },
    finalReward: { currency: 10, experience: 1, materials: {} },
    reason: 'test',
    createdAt: createdAt.toISOString(),
    status: 'approved',
  };
}

function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

describe('web storage history chunks', () => {
  const now = new Date();
  const oldDate = new Date(now.getFullYear(), now.getMonth() - 6, 10, 10, 0, 0);
  const recentDate = new Date(now.getFullYear(), now.getMonth(), 2, 10, 0, 0);
  const oldMonth = monthKeyOf(oldDate);

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('merges month chunks on synchronous load', () => {
    const chunk = {
      version: HISTORY_CHUNK_VERSION,
      month: oldMonth,
      sessionHistory: [makeSession('old', oldDate)],
      rewards: [makeReward('old-reward', oldDate)],
      appliedRewardSessionIds: ['old'],
    };
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
    );
    window.localStorage.setItem(HISTORY_MANIFEST_KEY, serializeHistoryManifest([oldMonth]));
    window.localStorage.setItem(historyChunkKey(oldMonth), JSON.stringify(chunk));

    const state = loadAppState();

    expect(didLastAppStateLoadFail()).toBe(false);
    expect(state.sessionHistory.map((session) => session.id).sort()).toEqual(['old', 'recent']);
    expect(state.rewards.map((reward) => reward.id)).toEqual(['old-reward']);
  });

  it('ignores an unlisted chunk when the manifest is valid', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
    );
    window.localStorage.setItem(HISTORY_MANIFEST_KEY, serializeHistoryManifest([]));
    window.localStorage.setItem(
      historyChunkKey(oldMonth),
      JSON.stringify({
        version: HISTORY_CHUNK_VERSION,
        month: oldMonth,
        sessionHistory: [makeSession('old', oldDate)],
        rewards: [],
        appliedRewardSessionIds: [],
      }),
    );

    const state = loadAppState();

    expect(state.sessionHistory.map((session) => session.id)).toEqual(['recent']);
  });

  it('recovers chunks when the manifest is missing', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
    );
    window.localStorage.setItem(
      historyChunkKey(oldMonth),
      JSON.stringify({
        version: HISTORY_CHUNK_VERSION,
        month: oldMonth,
        sessionHistory: [makeSession('old', oldDate)],
        rewards: [],
        appliedRewardSessionIds: [],
      }),
    );

    const state = loadAppState();

    expect(state.sessionHistory.map((session) => session.id).sort()).toEqual(['old', 'recent']);
  });

  it('splits on synchronous save and removes stale chunks', () => {
    const orphanMonth = '2020-01';
    window.localStorage.setItem(historyChunkKey(orphanMonth), 'orphan');
    const state = {
      ...initialAppState(),
      sessionHistory: [makeSession('recent', recentDate), makeSession('old', oldDate)],
      rewards: [makeReward('old-reward', oldDate)],
    };

    saveAppState(state);

    const main = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as {
      sessionHistory: WorkSession[];
    };
    expect(main.sessionHistory.map((session) => session.id)).toEqual(['recent']);
    expect(window.localStorage.getItem(historyChunkKey(oldMonth))).not.toBeNull();
    expect(window.localStorage.getItem(historyChunkKey(orphanMonth))).toBeNull();
    const manifest = JSON.parse(
      window.localStorage.getItem(HISTORY_MANIFEST_KEY) ?? '{}',
    ) as { months: string[] };
    expect(manifest.months).toEqual([oldMonth]);
  });

  it('stops saving when a listed chunk cannot be read', () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
    );
    window.localStorage.setItem(HISTORY_MANIFEST_KEY, serializeHistoryManifest([oldMonth]));
    window.localStorage.setItem(historyChunkKey(oldMonth), '{broken');

    const state = loadAppState();

    expect(didLastAppStateLoadFail()).toBe(true);
    expect(state.sessionHistory.map((session) => session.id)).toEqual(['recent']);
    expect(window.localStorage.getItem(historyChunkKey(oldMonth))).toBe('{broken');
  });

  it('clears the main key, manifest, legacy key, and chunks', () => {
    window.localStorage.setItem(STORAGE_KEY, 'current');
    window.localStorage.setItem(LEGACY_STORAGE_KEY, 'legacy');
    window.localStorage.setItem(HISTORY_MANIFEST_KEY, serializeHistoryManifest([oldMonth]));
    window.localStorage.setItem(historyChunkKey(oldMonth), 'chunk');

    clearAppState();

    expect(window.localStorage.length).toBe(0);
  });
});
