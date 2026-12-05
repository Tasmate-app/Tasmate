import { describe, expect, it } from 'vitest';
import type { RewardRecord, WorkSession } from '@tasmate/types';
import { createAppStore, type TaskInput } from '../src/store';
import { initialAppState } from '../src/appState';
import { serializeBackup } from '../src/backup';
import {
  HISTORY_CHUNK_VERSION,
  HISTORY_MANIFEST_KEY,
  historyChunkKey,
  serializeHistoryManifest,
} from '../src/historyChunks';
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  clearAppStateFromStorage,
  createAsyncStorageAdapter,
  loadAppStateFromStorage,
  parseStoredAppState,
} from '../src/storage';

function taskInput(title: string): TaskInput {
  return {
    title,
    description: '',
    category: '勉強',
    estimatedMinutes: 25,
  };
}

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  const writes: string[] = [];
  const keyWrites = new Map<string, number>();
  let activeWrites = 0;
  let maxActiveWrites = 0;
  let attempts = 0;
  let reads = 0;
  let delayMs = 0;
  let shouldFail = false;
  let shouldFailRead = false;

  const adapter = {
    async getItem(key: string): Promise<string | null> {
      reads += 1;
      if (shouldFailRead) throw new Error('read failed');
      return data.get(key) ?? null;
    },
    async setItem(key: string, value: string): Promise<void> {
      attempts += 1;
      keyWrites.set(key, (keyWrites.get(key) ?? 0) + 1);
      activeWrites += 1;
      maxActiveWrites = Math.max(maxActiveWrites, activeWrites);
      try {
        if (delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
        if (shouldFail) throw new Error('write failed');
        data.set(key, value);
        writes.push(value);
      } finally {
        activeWrites -= 1;
      }
    },
    async removeItem(key: string): Promise<void> {
      data.delete(key);
    },
    async getKeys(): Promise<string[]> {
      return [...data.keys()];
    },
  };

  return {
    adapter,
    data,
    writes,
    writesForKey(key: string) {
      return keyWrites.get(key) ?? 0;
    },
    get maxActiveWrites() {
      return maxActiveWrites;
    },
    get attempts() {
      return attempts;
    },
    get reads() {
      return reads;
    },
    setDelay(value: number) {
      delayMs = value;
    },
    failWrites() {
      shouldFail = true;
    },
    allowWrites() {
      shouldFail = false;
    },
    failReads() {
      shouldFailRead = true;
    },
  };
}

describe('shared app store persistence', () => {
  it('hydrates saved state without immediately writing it back', async () => {
    const persisted = {
      ...initialAppState(),
      inventory: { ...initialAppState().inventory, currency: 777 },
    };
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(persisted) });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    expect(store.getState().hasHydrated).toBe(false);
    await store.getState().hydrate();

    expect(store.getState().hasHydrated).toBe(true);
    expect(store.getState().inventory.currency).toBe(777);
    await store.getState().flush();
    expect(storage.writes).toHaveLength(0);
  });

  it('does not save changes made before hydration', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    store.getState().createTask(taskInput('before hydration'));
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(storage.writes).toHaveLength(0);
    await store.getState().hydrate();
    expect(store.getState().hasHydrated).toBe(true);
  });

  it('saves only the persisted fields in the existing JSON format', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();

    store.getState().createTask(taskInput('saved task'));
    await store.getState().flush();

    expect(storage.writes).toHaveLength(1);
    const saved = JSON.parse(storage.writes[0]) as Record<string, unknown>;
    expect(saved['version']).toBe(1);
    expect(Array.isArray(saved['tasks'])).toBe(true);
    expect(saved['hasHydrated']).toBeUndefined();
    expect(saved['storageError']).toBeUndefined();
    expect(saved['createTask']).toBeUndefined();
    expect((saved['tasks'] as Array<{ title: string }>)[0]?.title).toBe('saved task');
  });

  it('serializes writes so an older snapshot cannot overwrite a newer one', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();
    storage.setDelay(10);

    store.getState().createTask(taskInput('first'));
    const firstFlush = store.getState().flush();
    store.getState().createTask(taskInput('second'));
    const secondFlush = store.getState().flush();

    await Promise.all([firstFlush, secondFlush]);
    expect(storage.maxActiveWrites).toBe(1);
    const saved = JSON.parse(storage.writes[storage.writes.length - 1]) as {
      tasks: Array<{ title: string }>;
    };
    expect(saved.tasks.map((task) => task.title)).toEqual(['second', 'first']);
  });

  it('does not persist a snapshot that was undone before the debounce fires', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 20 });
    await store.getState().hydrate();

    store.getState().createTask(taskInput('base'));
    await store.getState().flush();
    const saved = storage.writes[storage.writes.length - 1];

    store.getState().toggleFacility('f-coin');
    store.getState().toggleFacility('f-coin');
    await store.getState().flush();

    expect(storage.writes[storage.writes.length - 1]).toBe(saved);
  });

  it('saves the reverted state after an in-flight write finishes', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 20 });
    await store.getState().hydrate();

    store.getState().createTask(taskInput('base'));
    await store.getState().flush();
    const saved = storage.writes[storage.writes.length - 1];
    storage.setDelay(20);

    store.getState().toggleFacility('f-coin');
    const firstFlush = store.getState().flush();
    await new Promise((resolve) => setTimeout(resolve, 5));
    store.getState().toggleFacility('f-coin');
    const secondFlush = store.getState().flush();

    await Promise.all([firstFlush, secondFlush]);
    expect(storage.writes[storage.writes.length - 1]).toBe(saved);
  });

  it('retries a failed write on flush', async () => {
    const storage = createMemoryStorage();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();
    storage.failWrites();

    store.getState().createTask(taskInput('fails'));
    await store.getState().flush();

    expect(store.getState().storageError).toBe('write failed');
    expect(storage.attempts).toBe(2);
    expect(storage.writes).toHaveLength(0);

    storage.allowWrites();
    await store.getState().flush();

    expect(storage.writes).toHaveLength(1);
    expect(store.getState().storageError).toBeNull();
  });

  it('does not overwrite existing data when the storage read fails', async () => {
    const raw = JSON.stringify({
      ...initialAppState(),
      inventory: { ...initialAppState().inventory, currency: 777 },
    });
    const storage = createMemoryStorage({ [STORAGE_KEY]: raw });
    storage.failReads();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    await store.getState().hydrate();

    expect(store.getState().hasHydrated).toBe(true);
    expect(store.getState().storageError).not.toBeNull();

    store.getState().createTask(taskInput('must not overwrite'));
    await store.getState().flush();

    expect(storage.writes).toHaveLength(0);
    expect(storage.data.get(STORAGE_KEY)).toBe(raw);
  });

  it('migrates legacy storage key to the current key', async () => {
    const legacy = {
      ...initialAppState(),
      inventory: { ...initialAppState().inventory, currency: 42 },
    };
    const storage = createMemoryStorage({ [LEGACY_STORAGE_KEY]: JSON.stringify(legacy) });

    const result = await loadAppStateFromStorage(storage.adapter);

    expect(result.migratedFromLegacy).toBe(true);
    expect(result.state?.inventory.currency).toBe(42);
    expect(storage.data.has(LEGACY_STORAGE_KEY)).toBe(false);
    expect(storage.data.has(STORAGE_KEY)).toBe(true);
  });

  it('keeps running with initial state without overwriting corrupt data', async () => {
    const raw = '{not json';
    const storage = createMemoryStorage({ [STORAGE_KEY]: raw });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    await store.getState().hydrate();

    expect(store.getState().hasHydrated).toBe(true);
    expect(store.getState().storageError).not.toBeNull();
    expect(store.getState().tasks).toHaveLength(0);
    expect(store.getState().canPersist).toBe(false);

    store.getState().createTask(taskInput('must not overwrite'));
    await store.getState().flush();

    expect(storage.writes).toHaveLength(0);
    expect(storage.data.get(STORAGE_KEY)).toBe(raw);
  });

  it('stops persisting when a month chunk cannot be read', async () => {
    const month = '2025-01';
    const main = {
      ...initialAppState(),
      inventory: { ...initialAppState().inventory, currency: 42 },
      sessionHistory: [makeSession('recent', new Date())],
    };
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify(main),
      [HISTORY_MANIFEST_KEY]: serializeHistoryManifest([month]),
      [historyChunkKey(month)]: '{broken',
    });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    await store.getState().hydrate();

    expect(store.getState().canPersist).toBe(false);
    expect(store.getState().inventory.currency).toBe(42);

    store.getState().createTask(taskInput('must not overwrite'));
    await store.getState().flush();

    expect(storage.writes).toHaveLength(0);
    expect(storage.data.get(historyChunkKey(month))).toBe('{broken');
  });

  it('resumes persistence after importing a valid backup', async () => {
    const raw = JSON.stringify({
      ...initialAppState(),
      inventory: { ...initialAppState().inventory, currency: 777 },
    });
    const storage = createMemoryStorage({ [STORAGE_KEY]: raw });
    storage.failReads();
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });

    await store.getState().hydrate();
    expect(store.getState().canPersist).toBe(false);

    const result = store
      .getState()
      .importAppState(serializeBackup(initialAppState(), new Date('2026-12-03T00:00:00.000Z')));

    expect(result.ok).toBe(true);
    expect(store.getState().canPersist).toBe(true);

    await store.getState().flush();

    expect(storage.writes).toHaveLength(1);
    expect(parseStoredAppState(storage.data.get(STORAGE_KEY) ?? '')).not.toBeNull();
    expect(storage.data.get(STORAGE_KEY)).not.toBe(raw);
  });

  it('wraps an AsyncStorage-like object and clears both keys', async () => {
    const values = new Map<string, string>([
      [STORAGE_KEY, 'current'],
      [LEGACY_STORAGE_KEY, 'legacy'],
    ]);
    const adapter = createAsyncStorageAdapter({
      async getItem(key) {
        return values.get(key) ?? null;
      },
      async setItem(key, value) {
        values.set(key, value);
      },
      async removeItem(key) {
        values.delete(key);
      },
    });

    expect(await adapter.getItem(STORAGE_KEY)).toBe('current');
    await adapter.setItem(STORAGE_KEY, 'updated');
    expect(await adapter.getItem(STORAGE_KEY)).toBe('updated');

    await clearAppStateFromStorage(adapter);
    expect(values.size).toBe(0);
  });

  it('rejects malformed saved data', () => {
    expect(parseStoredAppState('{')).toBeNull();
    expect(parseStoredAppState(JSON.stringify({ version: 1 }))).toBeNull();
  });
});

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
    categoryIdSnapshot: 'cat-study',
    categoryNameSnapshot: '勉強',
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

describe('history chunk persistence', () => {
  const now = new Date();
  const oldDate = new Date(now.getFullYear(), now.getMonth() - 5, 12, 10, 0, 0);
  const recentDate = new Date(now.getFullYear(), now.getMonth(), 3, 10, 0, 0);
  const oldMonth = monthKeyOf(oldDate);

  function persistedState() {
    return {
      ...initialAppState(),
      sessionHistory: [
        makeSession('recent', recentDate),
        makeSession('old', oldDate),
      ],
      rewards: [makeReward('old-reward', oldDate), makeReward('recent-reward', recentDate)],
      appliedRewardSessionIds: ['recent', 'old'],
    };
  }

  it('splits old history into month chunks and restores it on load', async () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(persistedState()) });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();
    await store.getState().flush();

    const main = JSON.parse(storage.data.get(STORAGE_KEY) ?? '{}') as {
      sessionHistory: WorkSession[];
      rewards: RewardRecord[];
      appliedRewardSessionIds: string[];
    };
    expect(main.sessionHistory.map((session) => session.id)).toEqual(['recent']);
    expect(main.rewards.map((reward) => reward.id)).toEqual(['recent-reward']);
    expect(main.appliedRewardSessionIds).toEqual(['recent']);

    const chunkRaw = storage.data.get(historyChunkKey(oldMonth));
    expect(chunkRaw).toBeDefined();
    const chunk = JSON.parse(chunkRaw ?? '{}') as {
      sessionHistory: WorkSession[];
      rewards: RewardRecord[];
      appliedRewardSessionIds: string[];
    };
    expect(chunk.sessionHistory.map((session) => session.id)).toEqual(['old']);
    expect(chunk.rewards.map((reward) => reward.id)).toEqual(['old-reward']);
    expect(chunk.appliedRewardSessionIds).toEqual(['old']);

    const manifest = JSON.parse(storage.data.get(HISTORY_MANIFEST_KEY) ?? '{}') as {
      months: string[];
    };
    expect(manifest.months).toContain(oldMonth);

    const reopened = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await reopened.getState().hydrate();
    expect(reopened.getState().sessionHistory.map((session) => session.id).sort()).toEqual([
      'old',
      'recent',
    ]);
    expect(reopened.getState().rewards.map((reward) => reward.id).sort()).toEqual([
      'old-reward',
      'recent-reward',
    ]);
    expect(reopened.getState().appliedRewardSessionIds.sort()).toEqual(['old', 'recent']);
    await reopened.getState().flush();
  });

  it('does not rewrite month chunks for unrelated state changes', async () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(persistedState()) });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();
    await store.getState().flush();

    const chunkWrites = storage.writesForKey(historyChunkKey(oldMonth));
    expect(chunkWrites).toBe(1);

    store.getState().toggleFacility('f-coin');
    await store.getState().flush();

    expect(storage.writesForKey(historyChunkKey(oldMonth))).toBe(chunkWrites);
  });

  it('removes month chunks when history is reset', async () => {
    const storage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify(persistedState()) });
    const store = createAppStore({ storage: storage.adapter, saveDebounceMs: 0 });
    await store.getState().hydrate();
    await store.getState().flush();
    expect(storage.data.has(historyChunkKey(oldMonth))).toBe(true);

    store.getState().resetAll();
    await store.getState().flush();

    expect(storage.data.has(historyChunkKey(oldMonth))).toBe(false);
    const main = JSON.parse(storage.data.get(STORAGE_KEY) ?? '{}') as {
      sessionHistory: WorkSession[];
    };
    expect(main.sessionHistory).toHaveLength(0);
    const manifest = JSON.parse(storage.data.get(HISTORY_MANIFEST_KEY) ?? '{}') as {
      months: string[];
    };
    expect(manifest.months).toEqual([]);
  });

  it('recovers chunks when the manifest is broken', async () => {
    const chunk = {
      version: HISTORY_CHUNK_VERSION,
      month: oldMonth,
      sessionHistory: [makeSession('old', oldDate)],
      rewards: [],
      appliedRewardSessionIds: ['old'],
    };
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
      [HISTORY_MANIFEST_KEY]: '{broken',
      [historyChunkKey(oldMonth)]: JSON.stringify(chunk),
    });

    const result = await loadAppStateFromStorage(storage.adapter);

    expect(result.state?.sessionHistory.map((session) => session.id).sort()).toEqual([
      'old',
      'recent',
    ]);
    expect(result.error).not.toBeNull();
    // 目次は次回保存で作り直す
    expect(result.history.manifest).toBeNull();
  });

  it('skips a broken chunk and keeps the rest', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
      [HISTORY_MANIFEST_KEY]: serializeHistoryManifest([oldMonth]),
      [historyChunkKey(oldMonth)]: '{broken',
    });

    const result = await loadAppStateFromStorage(storage.adapter);

    expect(result.state?.sessionHistory.map((session) => session.id)).toEqual(['recent']);
    expect(result.error).not.toBeNull();
  });

  it('removes chunks that the manifest does not list', async () => {
    const orphanMonth = '2020-01';
    const storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        ...initialAppState(),
        sessionHistory: [makeSession('recent', recentDate)],
      }),
      [HISTORY_MANIFEST_KEY]: serializeHistoryManifest([]),
      [historyChunkKey(orphanMonth)]: JSON.stringify({
        version: HISTORY_CHUNK_VERSION,
        month: orphanMonth,
        sessionHistory: [makeSession('orphan', new Date(2020, 0, 5))],
        rewards: [],
        appliedRewardSessionIds: [],
      }),
    });

    const result = await loadAppStateFromStorage(storage.adapter);

    expect(result.state?.sessionHistory.map((session) => session.id)).toEqual(['recent']);
    expect(storage.data.has(historyChunkKey(orphanMonth))).toBe(false);
  });

  it('does not rewrite existing chunks on the first save after a synchronous load', async () => {
    const initial = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify(persistedState()),
    });
    const seeded = createAppStore({ storage: initial.adapter, saveDebounceMs: 0 });
    await seeded.getState().hydrate();
    await seeded.getState().flush();

    const loaded = await loadAppStateFromStorage(initial.adapter);
    expect(loaded.state).not.toBeNull();
    const chunkWritesBefore = initial.writesForKey(historyChunkKey(oldMonth));

    const store = createAppStore({
      storage: initial.adapter,
      initialState: loaded.state ?? initialAppState(),
      saveDebounceMs: 0,
      initialPersistence: {
        mainJson: loaded.serialized,
        manifestJson: loaded.history.manifest,
        chunks: loaded.history.chunks,
      },
    });
    await store.getState().flush();
    expect(initial.writesForKey(historyChunkKey(oldMonth))).toBe(chunkWritesBefore);

    store.getState().toggleFacility('f-coin');
    await store.getState().flush();

    expect(initial.writesForKey(historyChunkKey(oldMonth))).toBe(chunkWritesBefore);
  });

  it('clears month chunks and the manifest together', async () => {
    const values = new Map<string, string>([
      [STORAGE_KEY, 'current'],
      [LEGACY_STORAGE_KEY, 'legacy'],
      [HISTORY_MANIFEST_KEY, serializeHistoryManifest([oldMonth])],
      [historyChunkKey(oldMonth), 'chunk'],
    ]);
    const adapter = createAsyncStorageAdapter({
      async getItem(key) {
        return values.get(key) ?? null;
      },
      async setItem(key, value) {
        values.set(key, value);
      },
      async removeItem(key) {
        values.delete(key);
      },
    });

    await clearAppStateFromStorage(adapter);

    expect(values.size).toBe(0);
  });
});
