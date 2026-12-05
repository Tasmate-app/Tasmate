import {
  HISTORY_MANIFEST_KEY,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  historyChunkKey,
  historyMonthFromChunkKey,
  initialAppState,
  mergeHistoryChunks,
  parseHistoryManifest,
  parseHistoryMonthChunk,
  parseStoredAppState,
  serializeHistoryManifest,
  splitStateForStorage,
  type AppState,
  type HistoryMonthChunk,
  type PersistedHistorySnapshot,
  type StorageAdapter,
} from '@tasmate/core';

export { LEGACY_STORAGE_KEY, STORAGE_KEY };

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Web用のStorageAdapter。
 * 書き込みは同期的に実行してからPromiseを返すため、beforeunload時のflushでも失われにくい。
 */
export const webStorageAdapter: StorageAdapter = {
  async getItem(key) {
    return getLocalStorage()?.getItem(key) ?? null;
  },
  async setItem(key, value) {
    getLocalStorage()?.setItem(key, value);
  },
  async removeItem(key) {
    getLocalStorage()?.removeItem(key);
  },
  async getKeys() {
    const storage = getLocalStorage();
    if (storage === null) return [];
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key !== null) keys.push(key);
    }
    return keys;
  },
};

let lastLoadFailed = false;
let initialPersistence: PersistedHistorySnapshot | null = null;

/**
 * 直近の loadAppState が保存先の読み込み、または保存データの検証に失敗したか。
 * 破損データも含めて、既存データを上書きしてはいけない状態を表す。
 */
export function didLastAppStateLoadFail(): boolean {
  return lastLoadFailed;
}

/** 同期読み込み時の保存内容。起動直後の全履歴の書き直しを避けるために使う */
export function getInitialPersistenceSnapshot(): PersistedHistorySnapshot | null {
  return initialPersistence;
}

function discoverHistoryMonths(storage: Storage): string[] {
  const months: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key === null) continue;
    const month = historyMonthFromChunkKey(key);
    if (month !== null) months.push(month);
  }
  return months;
}

interface LoadedRawChunk {
  month: string;
  chunk: HistoryMonthChunk;
  serialized: string;
}

interface ReadHistoryResult {
  chunks: LoadedRawChunk[];
  manifestJson: string | null;
  /** 目次や実キーから見つかった月チャンクの一部を解析できなかった */
  unreadable: boolean;
}

function readHistoryChunks(storage: Storage): ReadHistoryResult {
  try {
    const manifestRaw = storage.getItem(HISTORY_MANIFEST_KEY);
    const manifest = parseHistoryManifest(manifestRaw);
    let months: string[];
    if (manifest !== null) {
      months = manifest.months;
      // 目次が正なので、載っていないチャンクは中断した書き込みの残骸として掃除する
      const listed = new Set(months);
      for (const month of discoverHistoryMonths(storage)) {
        if (!listed.has(month)) storage.removeItem(historyChunkKey(month));
      }
    } else {
      // 目次が無い・壊れている場合は実キーから復元する
      months = discoverHistoryMonths(storage);
    }

    const chunks: LoadedRawChunk[] = [];
    let unreadable = false;
    for (const month of months) {
      const serialized = storage.getItem(historyChunkKey(month));
      const chunk = parseHistoryMonthChunk(serialized);
      if (chunk !== null && serialized !== null) {
        chunks.push({ month: chunk.month, chunk, serialized });
      } else {
        unreadable = true;
      }
    }
    return {
      chunks,
      // 壊れた目次は次回保存で作り直す
      manifestJson: manifest !== null ? manifestRaw : null,
      unreadable,
    };
  } catch {
    return { chunks: [], manifestJson: null, unreadable: true };
  }
}

/**
 * Web版の同期読み込み。
 * メインキーと月次チャンクを結合し、メモリ上は全履歴として復元する。
 */
export function loadAppState(): AppState {
  lastLoadFailed = false;
  initialPersistence = null;
  if (typeof window === 'undefined') return initialAppState();

  try {
    const storage = getLocalStorage();
    if (storage === null) {
      lastLoadFailed = true;
      console.warn('[storage] 保存先を利用できないため初期状態で起動します');
      return initialAppState();
    }

    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const state = parseStoredAppState(raw);
      if (state !== null) {
        const history = readHistoryChunks(storage);
        initialPersistence = {
          mainJson: JSON.stringify(state),
          manifestJson: history.manifestJson,
          chunks: history.chunks.map((entry) => ({
            month: entry.month,
            serialized: entry.serialized,
          })),
        };
        if (history.unreadable) {
          // 読めない履歴を目次から外して上書きしないよう、この起動中は保存を停止する
          lastLoadFailed = true;
          console.warn('[storage] 過去の履歴の一部を読み込めないため自動保存を停止します');
        }
        return mergeHistoryChunks(
          state,
          history.chunks.map((entry) => entry.chunk),
        );
      }
      lastLoadFailed = true;
      console.warn('[storage] 保存データの形式が不正のため初期状態で起動します');
      return initialAppState();
    }

    const legacyRaw = storage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw === null) return initialAppState();
    const legacy = parseStoredAppState(legacyRaw);
    if (legacy === null) {
      lastLoadFailed = true;
      console.warn('[storage] 旧保存データの形式が不正のため初期状態で起動します');
      return initialAppState();
    }
    const serialized = JSON.stringify(legacy);
    storage.setItem(STORAGE_KEY, serialized);
    storage.removeItem(LEGACY_STORAGE_KEY);
    initialPersistence = { mainJson: serialized, manifestJson: null, chunks: [] };
    return legacy;
  } catch (error) {
    lastLoadFailed = true;
    console.warn('[storage] 保存データの読み込みに失敗したため初期状態で起動します', error);
    return initialAppState();
  }
}

/**
 * Web版の同期保存（beforeunload など、非同期完了を待てない場面用）。
 * 非同期保存と同じ順序（チャンク → 目次 → メイン）で書き込む。
 */
export function saveAppState(state: AppState): void {
  const storage = getLocalStorage();
  if (storage === null) return;
  try {
    const split = splitStateForStorage(state, new Date());
    const months = new Map<string, HistoryMonthChunk>();
    for (const [month, chunk] of split.months) months.set(month, chunk);
    const discoveredMonths = discoverHistoryMonths(storage);
    const removedMonths = discoveredMonths.filter((month) => !months.has(month));

    for (const [month, chunk] of months) {
      const key = historyChunkKey(month);
      const json = JSON.stringify(chunk);
      if (storage.getItem(key) !== json) storage.setItem(key, json);
    }

    // 追加がある場合は、メインを書き換える前に目次へ載せる（クラッシュ時の消失防止）
    if (months.size > 0) {
      const beforeMain =
        removedMonths.length > 0
          ? serializeHistoryManifest([...new Set([...discoveredMonths, ...months.keys()])])
          : serializeHistoryManifest([...months.keys()]);
      if (storage.getItem(HISTORY_MANIFEST_KEY) !== beforeMain) {
        storage.setItem(HISTORY_MANIFEST_KEY, beforeMain);
      }
    }

    const mainJson = JSON.stringify(split.main);
    if (storage.getItem(STORAGE_KEY) !== mainJson) storage.setItem(STORAGE_KEY, mainJson);

    // 削除がある場合は、メインを書き換えた後に目次とチャンクを掃除する
    if (months.size === 0 || removedMonths.length > 0) {
      const finalManifest = serializeHistoryManifest([...months.keys()]);
      if (storage.getItem(HISTORY_MANIFEST_KEY) !== finalManifest) {
        storage.setItem(HISTORY_MANIFEST_KEY, finalManifest);
      }
    }

    for (const month of removedMonths) storage.removeItem(historyChunkKey(month));
  } catch (error) {
    console.warn('[storage] 保存に失敗しました（容量不足の可能性）', error);
  }
}

export function clearAppState(): void {
  try {
    const storage = getLocalStorage();
    if (storage === null) return;
    storage.removeItem(STORAGE_KEY);
    storage.removeItem(LEGACY_STORAGE_KEY);
    storage.removeItem(HISTORY_MANIFEST_KEY);
    for (const month of discoverHistoryMonths(storage)) {
      storage.removeItem(historyChunkKey(month));
    }
  } catch (error) {
    console.warn('[storage] 削除に失敗しました', error);
  }
}
