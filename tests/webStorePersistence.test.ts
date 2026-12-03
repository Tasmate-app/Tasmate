// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEGACY_STORAGE_KEY, STORAGE_KEY, initialAppState } from '@tasmate/core';

type ExitHandler = () => void;

let exitHandlers: Map<string, ExitHandler>;

function captureExitHandlers(): void {
  exitHandlers = new Map();
  vi.spyOn(window, 'addEventListener').mockImplementation(((
    type: string,
    listener: EventListenerOrEventListenerObject | null,
  ) => {
    if (
      typeof listener === 'function' &&
      (type === 'beforeunload' || type === 'pagehide')
    ) {
      exitHandlers.set(type, listener as ExitHandler);
    }
  }) as typeof window.addEventListener);
}

async function loadStore() {
  const { useAppStore } = await import('../src/stores/appStore');
  return useAppStore;
}

function fireExit(type: 'beforeunload' | 'pagehide'): void {
  exitHandlers.get(type)?.();
}

describe('Webストアの終了時保存', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
    window.localStorage.clear();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    captureExitHandlers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('破損した保存データを終了時に上書きしない', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const store = await loadStore();

    expect(store.getState().canPersist).toBe(false);

    fireExit('beforeunload');
    fireExit('pagehide');

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{not json');
  });

  it('破損した旧保存データを終了時に上書きしない', async () => {
    window.localStorage.setItem(LEGACY_STORAGE_KEY, '{not json');
    const store = await loadStore();

    expect(store.getState().canPersist).toBe(false);

    fireExit('beforeunload');
    fireExit('pagehide');

    expect(window.localStorage.getItem(LEGACY_STORAGE_KEY)).toBe('{not json');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('保存データの読み込みに失敗した場合は終了時に上書きしない', async () => {
    const raw = JSON.stringify(initialAppState());
    window.localStorage.setItem(STORAGE_KEY, raw);
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    const store = await loadStore();
    getItem.mockRestore();

    expect(store.getState().canPersist).toBe(false);

    fireExit('beforeunload');
    fireExit('pagehide');

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  it('保護モードでない場合は終了時に最新状態を保存する', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialAppState()));
    const store = await loadStore();

    expect(store.getState().canPersist).toBe(true);

    store.setState((state) => ({
      inventory: { ...state.inventory, currency: 888 },
    }));

    fireExit('pagehide');

    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as {
      inventory?: { currency?: number };
    };
    expect(saved.inventory?.currency).toBe(888);

    await store.getState().flush();
  });
});
