import {
  isValidAppState,
  normalizeAppState,
  type AppState,
} from './appState';
import {
  HISTORY_MANIFEST_KEY,
  historyChunkKey,
  historyMonthFromChunkKey,
  mergeHistoryChunks,
  parseHistoryManifest,
  parseHistoryMonthChunk,
  type HistoryMonthChunk,
} from './historyChunks';

/**
 * プラットフォーム非依存の保存インターフェース。
 * Web は localStorage、Native は AsyncStorage をアダプタで包んで利用する。
 */
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  /** 実装できる場合のみ。月次チャンクの取りこぼし復旧に使う */
  getKeys?(): Promise<string[]>;
}

/** AsyncStorage と互換性のある最小インターフェース */
export interface AsyncStorageLike {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys?(): Promise<readonly string[]>;
}

export const STORAGE_KEY = 'tasmate:state:v1';
export const LEGACY_STORAGE_KEY = 'study-quest:state:v1';
export const DEFAULT_SAVE_DEBOUNCE_MS = 150;

/** @react-native-async-storage/async-storage を StorageAdapter へ変換する */
export function createAsyncStorageAdapter(storage: AsyncStorageLike): StorageAdapter {
  const adapter: StorageAdapter = {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => storage.setItem(key, value),
    removeItem: (key) => storage.removeItem(key),
  };
  if (storage.getAllKeys !== undefined) {
    adapter.getKeys = async () => [...(await storage.getAllKeys!())];
  }
  return adapter;
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '保存データの読み込みに失敗しました';
}

/**
 * 保存文字列を検証・正規化する。壊れた JSON や形式不正は null。
 * 既存フィールドは保持し、不足フィールドだけ normalizeAppState で補完する。
 */
export function parseStoredAppState(raw: string): AppState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isValidAppState(parsed)) return null;
    return normalizeAppState(parsed);
  } catch {
    return null;
  }
}

export interface LoadedHistoryChunk {
  month: string;
  /** 保存されていた生のJSON。再保存を避けるための比較に使う */
  serialized: string;
}

/**
 * 同期読み込みした保存内容のスナップショット。
 * 起動直後の保存で全チャンクを書き直さないようにするため、
 * 読み込んだ内容をそのまま保存済みの基準として渡す。
 */
export interface PersistedHistorySnapshot {
  mainJson: string | null;
  manifestJson: string | null;
  chunks: LoadedHistoryChunk[];
}

export interface AppStateHistoryLoadInfo {
  /** 目次キーの生JSON。未作成なら null */
  manifest: string | null;
  chunks: LoadedHistoryChunk[];
  /** 履歴チャンクの読み込みに関する警告 */
  warning: string | null;
  /** 目次や実キーから見つかった月チャンクの一部を解析できなかった */
  unreadable: boolean;
}

export interface AppStateLoadResult {
  state: AppState | null;
  /** 正規化後の保存文字列。直後の不要な再保存を避けるために使う */
  serialized: string | null;
  error: string | null;
  migratedFromLegacy: boolean;
  /** 保存先の読み込み、または一部の保存データの解析に失敗した場合 true。既存データを上書きしてはいけない */
  readFailed: boolean;
  /** 月次チャンクの読み込み結果 */
  history: AppStateHistoryLoadInfo;
}

export interface LoadAppStateOptions {
  storageKey?: string;
  legacyStorageKey?: string;
}

function emptyHistoryInfo(): AppStateHistoryLoadInfo {
  return { manifest: null, chunks: [], warning: null, unreadable: false };
}

/** 保存先から月次チャンクのキーを列挙する。未対応アダプタは空配列 */
async function listHistoryChunkMonths(storage: StorageAdapter): Promise<string[]> {
  if (storage.getKeys === undefined) return [];
  try {
    const keys = await storage.getKeys();
    return keys
      .map(historyMonthFromChunkKey)
      .filter((month): month is string => month !== null);
  } catch {
    return [];
  }
}

interface HistoryLoadResult {
  chunks: HistoryMonthChunk[];
  info: AppStateHistoryLoadInfo;
  /** 目次が無い/壊れていて、保存時に作り直す必要がある */
  needsManifestRewrite: boolean;
}

/**
 * 月次チャンクを読み込む。
 * 目次に載っている月だけを正とし、載っていないキーは書きかけの残骸として扱う。
 * ただし目次が無い・壊れている場合は、取りこぼしを防ぐため見つかったキーを復元する。
 */
async function loadHistoryChunks(storage: StorageAdapter): Promise<HistoryLoadResult> {
  let manifestRaw: string | null = null;
  try {
    manifestRaw = await storage.getItem(HISTORY_MANIFEST_KEY);
  } catch (error) {
    return {
      chunks: [],
      info: {
        manifest: null,
        chunks: [],
        warning: `履歴の目次を読み込めませんでした: ${toErrorMessage(error)}`,
        unreadable: true,
      },
      needsManifestRewrite: false,
    };
  }

  const manifest = parseHistoryManifest(manifestRaw);
  const manifestBroken = manifestRaw !== null && manifest === null;
  let months: string[];
  if (manifest !== null) {
    months = manifest.months;
    // 目次が正なので、載っていないチャンクは中断した書き込みの残骸として掃除する。
    // メインキーの履歴はまだ旧内容のままなので、ここで消しても履歴は失われない。
    const listed = new Set(months);
    for (const month of await listHistoryChunkMonths(storage)) {
      if (listed.has(month)) continue;
      try {
        await storage.removeItem(historyChunkKey(month));
      } catch {
        // 削除に失敗しても読み込みは継続する
      }
    }
  } else {
    // 目次なし・破損時は実キーから復元する（データ消失を避ける）
    months = await listHistoryChunkMonths(storage);
  }

  const chunks: HistoryMonthChunk[] = [];
  const loaded: LoadedHistoryChunk[] = [];
  let warning: string | null = manifestBroken
    ? '履歴の目次が壊れていたため、見つかった履歴から復元しました'
    : null;

  const raws = await Promise.all(
    months.map(async (month) => {
      try {
        return { month, raw: await storage.getItem(historyChunkKey(month)) };
      } catch {
        return { month, raw: null };
      }
    }),
  );

  let unreadable = false;
  for (const item of raws) {
    const chunk = parseHistoryMonthChunk(item.raw);
    if (chunk === null) {
      unreadable = true;
      warning ??= '過去の履歴の一部を読み込めませんでした';
      continue;
    }
    chunks.push(chunk);
    loaded.push({ month: chunk.month, serialized: item.raw as string });
  }

  return {
    chunks,
    info: { manifest: manifestRaw, chunks: loaded, warning, unreadable },
    needsManifestRewrite: manifestBroken || (manifestRaw === null && months.length > 0),
  };
}

/**
 * 保存データを読み込む。主キーが無い場合のみ旧キーから移行する。
 * 読み込み失敗時も例外を投げず、呼び出し側が初期状態で起動できるようにする。
 */
export async function loadAppStateFromStorage(
  storage: StorageAdapter,
  options: LoadAppStateOptions = {},
): Promise<AppStateLoadResult> {
  const storageKey = options.storageKey ?? STORAGE_KEY;
  const legacyStorageKey = options.legacyStorageKey ?? LEGACY_STORAGE_KEY;

  try {
    const raw = await storage.getItem(storageKey);
    if (raw !== null) {
      const state = parseStoredAppState(raw);
      if (state === null) {
        return {
          state: null,
          serialized: null,
          error: '保存データの形式が不正のため初期状態で起動します',
          migratedFromLegacy: false,
          readFailed: false,
          history: emptyHistoryInfo(),
        };
      }
      const historyResult = await loadHistoryChunks(storage);
      const merged = mergeHistoryChunks(state, historyResult.chunks);
      if (historyResult.needsManifestRewrite) {
        // 復元した月を次回保存で目次へ載せるため、目次なしとして扱う
        historyResult.info.manifest = null;
      }
      return {
        state: merged,
        serialized: JSON.stringify(state),
        error: historyResult.info.warning,
        migratedFromLegacy: false,
        readFailed: historyResult.info.unreadable,
        history: historyResult.info,
      };
    }

    const legacyRaw = await storage.getItem(legacyStorageKey);
    if (legacyRaw === null) {
      return {
        state: null,
        serialized: null,
        error: null,
        migratedFromLegacy: false,
        readFailed: false,
        history: emptyHistoryInfo(),
      };
    }
    const legacy = parseStoredAppState(legacyRaw);
    if (legacy === null) {
      return {
        state: null,
        serialized: null,
        error: '旧保存データの形式が不正のため初期状態で起動します',
        migratedFromLegacy: false,
        readFailed: false,
        history: emptyHistoryInfo(),
      };
    }

    const serialized = JSON.stringify(legacy);
    let migrationError: string | null = null;
    try {
      await storage.setItem(storageKey, serialized);
      await storage.removeItem(legacyStorageKey);
    } catch (error) {
      migrationError = toErrorMessage(error);
    }
    return {
      state: legacy,
      serialized,
      error: migrationError,
      migratedFromLegacy: true,
      readFailed: false,
      history: emptyHistoryInfo(),
    };
  } catch (error) {
    return {
      state: null,
      serialized: null,
      error: toErrorMessage(error),
      migratedFromLegacy: false,
      readFailed: true,
      history: emptyHistoryInfo(),
    };
  }
}

/** 保存データを削除する。月次チャンクと目次も削除する */
export async function clearAppStateFromStorage(
  storage: StorageAdapter,
  options: LoadAppStateOptions = {},
): Promise<void> {
  const storageKey = options.storageKey ?? STORAGE_KEY;
  const legacyStorageKey = options.legacyStorageKey ?? LEGACY_STORAGE_KEY;
  // 目次を消す前に、載っている月を控える
  const fromManifest = await readManifestMonths(storage);
  const fromKeys = await listHistoryChunkMonths(storage);
  await storage.removeItem(storageKey);
  await storage.removeItem(legacyStorageKey);
  await storage.removeItem(HISTORY_MANIFEST_KEY);

  const months = new Set([...fromKeys, ...fromManifest]);
  await Promise.all(
    [...months].map((month) => storage.removeItem(historyChunkKey(month))),
  );
}

async function readManifestMonths(storage: StorageAdapter): Promise<string[]> {
  try {
    const manifest = parseHistoryManifest(await storage.getItem(HISTORY_MANIFEST_KEY));
    return manifest?.months ?? [];
  } catch {
    return [];
  }
}
