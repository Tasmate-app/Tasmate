import { describe, expect, it } from 'vitest';
import type { RewardRecord, WorkSession } from '@tasmate/types';
import { initialAppState } from '../src/appState';
import {
  HISTORY_CHUNK_VERSION,
  mergeHistoryChunks,
  parseHistoryManifest,
  parseHistoryMonthChunk,
  serializeHistoryManifest,
  splitStateForStorage,
  type HistoryMonthChunk,
} from '../src/historyChunks';

function makeSession(id: string, startedAt: Date, overrides: Partial<WorkSession> = {}): WorkSession {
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
    categoryIdSnapshot: 'cat-study',
    categoryNameSnapshot: '勉強',
    subCategoryIdSnapshot: 'sub-math',
    subCategoryNameSnapshot: '数学',
    ...overrides,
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

const NOW = new Date(2026, 5, 15, 12, 0, 0);

function dateInMonth(monthOffset: number, day = 10): Date {
  return new Date(NOW.getFullYear(), NOW.getMonth() + monthOffset, day, 10, 0, 0);
}

describe('splitStateForStorage', () => {
  it('keeps the current and previous two months in main', () => {
    const state = {
      ...initialAppState(),
      sessionHistory: [
        makeSession('current', dateInMonth(0)),
        makeSession('previous', dateInMonth(-1)),
        makeSession('oldest-main', dateInMonth(-2)),
        makeSession('archived', dateInMonth(-3)),
        makeSession('very-old', dateInMonth(-8)),
      ],
    };

    const split = splitStateForStorage(state, NOW);

    expect(split.main.sessionHistory.map((session) => session.id)).toEqual([
      'current',
      'previous',
      'oldest-main',
    ]);
    expect([...split.months.keys()].sort()).toEqual(['2025-10', '2026-03']);
    expect(split.months.get('2026-03')?.sessionHistory.map((s) => s.id)).toEqual(['archived']);
    expect(split.months.get('2025-10')?.sessionHistory.map((s) => s.id)).toEqual(['very-old']);
  });

  it('moves rewards and applied ids with their month', () => {
    const state = {
      ...initialAppState(),
      sessionHistory: [
        makeSession('recent', dateInMonth(0)),
        makeSession('archived', dateInMonth(-4)),
      ],
      rewards: [makeReward('recent-reward', dateInMonth(0)), makeReward('old-reward', dateInMonth(-4))],
      appliedRewardSessionIds: ['recent', 'archived', 'unknown-id'],
    };

    const split = splitStateForStorage(state, NOW);

    expect(split.main.rewards.map((reward) => reward.id)).toEqual(['recent-reward']);
    expect(split.main.appliedRewardSessionIds).toEqual(['recent', 'unknown-id']);
    const archived = split.months.get('2026-02');
    expect(archived?.rewards.map((reward) => reward.id)).toEqual(['old-reward']);
    expect(archived?.appliedRewardSessionIds).toEqual(['archived']);
  });

  it('keeps sessions with invalid dates in main instead of dropping them', () => {
    const state = {
      ...initialAppState(),
      sessionHistory: [
        makeSession('invalid', dateInMonth(-6), {
          startedAt: 'not-a-date',
          firstStartedAt: 'not-a-date',
        }),
      ],
    };

    const split = splitStateForStorage(state, NOW);

    expect(split.main.sessionHistory.map((session) => session.id)).toEqual(['invalid']);
    expect(split.months.size).toBe(0);
  });
});

describe('mergeHistoryChunks', () => {
  it('merges chunks and deduplicates overlapping sessions, preferring the chunk', () => {
    const chunkSession = makeSession('overlap', dateInMonth(-4), { taskTitleSnapshot: 'from chunk' });
    const chunk: HistoryMonthChunk = {
      version: HISTORY_CHUNK_VERSION,
      month: '2026-02',
      sessionHistory: [chunkSession, makeSession('old-only', dateInMonth(-4))],
      rewards: [makeReward('old-reward', dateInMonth(-4))],
      appliedRewardSessionIds: ['overlap'],
    };
    const state = {
      ...initialAppState(),
      sessionHistory: [
        makeSession('recent', dateInMonth(0)),
        makeSession('overlap', dateInMonth(-4), { taskTitleSnapshot: 'from main' }),
      ],
      rewards: [makeReward('recent-reward', dateInMonth(0)), makeReward('old-reward', dateInMonth(-4))],
      appliedRewardSessionIds: ['recent', 'overlap'],
    };

    const merged = mergeHistoryChunks(state, [chunk]);

    expect(merged.sessionHistory.map((session) => session.id).sort()).toEqual([
      'old-only',
      'overlap',
      'recent',
    ]);
    expect(merged.sessionHistory.find((session) => session.id === 'overlap')?.taskTitleSnapshot).toBe(
      'from chunk',
    );
    expect(merged.rewards.map((reward) => reward.id).sort()).toEqual(['old-reward', 'recent-reward']);
    expect(merged.appliedRewardSessionIds.sort()).toEqual(['overlap', 'recent']);
  });

  it('sorts the merged session history newest first', () => {
    const chunk: HistoryMonthChunk = {
      version: HISTORY_CHUNK_VERSION,
      month: '2026-01',
      sessionHistory: [makeSession('a', dateInMonth(-5))],
      rewards: [],
      appliedRewardSessionIds: [],
    };
    const state = {
      ...initialAppState(),
      sessionHistory: [makeSession('b', dateInMonth(0))],
    };

    const merged = mergeHistoryChunks(state, [chunk]);

    expect(merged.sessionHistory.map((session) => session.id)).toEqual(['b', 'a']);
  });
});

describe('chunk parsing', () => {
  it('round-trips a chunk', () => {
    const chunk: HistoryMonthChunk = {
      version: HISTORY_CHUNK_VERSION,
      month: '2026-01',
      sessionHistory: [makeSession('a', dateInMonth(-5))],
      rewards: [makeReward('r', dateInMonth(-5))],
      appliedRewardSessionIds: ['a'],
    };

    const parsed = parseHistoryMonthChunk(JSON.stringify(chunk));

    expect(parsed?.month).toBe('2026-01');
    expect(parsed?.sessionHistory).toHaveLength(1);
    expect(parsed?.appliedRewardSessionIds).toEqual(['a']);
  });

  it('rejects broken or unsupported chunks', () => {
    expect(parseHistoryMonthChunk(null)).toBeNull();
    expect(parseHistoryMonthChunk('{')).toBeNull();
    expect(parseHistoryMonthChunk(JSON.stringify({ version: 99, month: '2026-01' }))).toBeNull();
    expect(parseHistoryMonthChunk(JSON.stringify({ version: 1, month: '2026-13' }))).toBeNull();
  });

  it('normalizes and sorts the manifest', () => {
    const raw = serializeHistoryManifest(['2026-03', '2025-12', '2026-03', 'bad']);
    const manifest = parseHistoryManifest(raw);
    expect(manifest?.months).toEqual(['2025-12', '2026-03']);
    expect(parseHistoryManifest('{')).toBeNull();
    // 一部でも不正な月があれば、有効な月を失わないよう目次全体を無効扱いにする
    expect(
      parseHistoryManifest(JSON.stringify({ version: 1, months: ['2025-12', 'bad'] })),
    ).toBeNull();
  });
});
