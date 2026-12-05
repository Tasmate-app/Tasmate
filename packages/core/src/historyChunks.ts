import type { RewardRecord, WorkSession } from '@tasmate/types';

import {
  isRewardRecord,
  isWorkSession,
  normalizeReward,
  normalizeWorkSession,
  type AppState,
} from './appState';

/**
 * 作業履歴の月単位分割保存。
 *
 * メインキーには直近数か月だけを残し、それより古い履歴は
 * `tasmate:history:v1:month:YYYY-MM` へ退避する。
 * 起動時は全チャンクを結合してメモリ上は従来どおり全履歴を扱う。
 */

/** メインキーへ残す履歴の月数（今月を含む） */
export const HISTORY_MAIN_MONTHS = 3;

export const HISTORY_CHUNK_VERSION = 1;
export const HISTORY_CHUNK_KEY_PREFIX = 'tasmate:history:v1:month:';
export const HISTORY_MANIFEST_KEY = 'tasmate:history:v1:index';

export interface HistoryMonthChunk {
  version: typeof HISTORY_CHUNK_VERSION;
  /** ローカル月キー YYYY-MM */
  month: string;
  sessionHistory: WorkSession[];
  rewards: RewardRecord[];
  appliedRewardSessionIds: string[];
}

export interface HistoryManifest {
  version: typeof HISTORY_CHUNK_VERSION;
  /** 退避済みの月キー（昇順） */
  months: string[];
}

export interface SplitAppState {
  /** 直近数か月の履歴だけを持つ保存用の状態 */
  main: AppState;
  /** 月キーごとの退避データ */
  months: Map<string, HistoryMonthChunk>;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pushToMapList<T>(map: Map<string, T[]>, key: string, value: T): void {
  const list = map.get(key);
  if (list === undefined) map.set(key, [value]);
  else list.push(value);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** ローカル月キー YYYY-MM */
export function localMonthKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function isHistoryMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function historyChunkKey(month: string): string {
  return `${HISTORY_CHUNK_KEY_PREFIX}${month}`;
}

export function historyMonthFromChunkKey(key: string): string | null {
  if (!key.startsWith(HISTORY_CHUNK_KEY_PREFIX)) return null;
  const month = key.slice(HISTORY_CHUNK_KEY_PREFIX.length);
  return isHistoryMonthKey(month) ? month : null;
}

function monthKeyFromIso(value: string | undefined): string | null {
  if (value === undefined) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return localMonthKey(date);
}

/** セッションの作業月。日付不正は null（メインに残す） */
export function sessionMonthKey(session: WorkSession): string | null {
  return monthKeyFromIso(session.firstStartedAt) ?? monthKeyFromIso(session.startedAt);
}

function rewardMonthKey(reward: RewardRecord): string | null {
  const date = new Date(reward.createdAt);
  if (Number.isNaN(date.getTime())) return null;
  return localMonthKey(date);
}

/** メインキーに残す月キー集合。`now` の月を基準に過去へ遡る */
export function mainMonthKeys(now: Date, count: number = HISTORY_MAIN_MONTHS): Set<string> {
  const safeCount = Math.max(1, Math.floor(count));
  const keys = new Set<string>();
  for (let offset = 0; offset < safeCount; offset += 1) {
    keys.add(localMonthKey(new Date(now.getFullYear(), now.getMonth() - offset, 1)));
  }
  return keys;
}

function byStartedAtDesc(a: WorkSession, b: WorkSession): number {
  return Date.parse(b.startedAt) - Date.parse(a.startedAt);
}

function byCreatedAtDesc(a: RewardRecord, b: RewardRecord): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

/**
 * 保存用にメインと月次チャンクへ振り分ける。
 * 日付不正・対応セッション不明の要素は失わないようにメインへ残す。
 */
export function splitStateForStorage(state: AppState, now: Date = new Date()): SplitAppState {
  const mainMonths = mainMonthKeys(now);
  const sessionMonthById = new Map<string, string>();
  const archivedSessions = new Map<string, WorkSession[]>();
  const mainSessions: WorkSession[] = [];

  for (const session of state.sessionHistory) {
    const month = sessionMonthKey(session);
    if (month === null) {
      mainSessions.push(session);
      continue;
    }
    sessionMonthById.set(session.id, month);
    if (mainMonths.has(month)) mainSessions.push(session);
    else pushToMapList(archivedSessions, month, session);
  }

  const archivedRewards = new Map<string, RewardRecord[]>();
  const mainRewards: RewardRecord[] = [];
  for (const reward of state.rewards) {
    const month = rewardMonthKey(reward);
    if (month === null || mainMonths.has(month)) mainRewards.push(reward);
    else pushToMapList(archivedRewards, month, reward);
  }

  const archivedIds = new Map<string, string[]>();
  const mainIds: string[] = [];
  for (const id of state.appliedRewardSessionIds) {
    const month = sessionMonthById.get(id);
    if (month === undefined || mainMonths.has(month)) mainIds.push(id);
    else pushToMapList(archivedIds, month, id);
  }

  const months = new Map<string, HistoryMonthChunk>();
  const monthKeys = new Set<string>([
    ...archivedSessions.keys(),
    ...archivedRewards.keys(),
    ...archivedIds.keys(),
  ]);
  for (const month of monthKeys) {
    months.set(month, {
      version: HISTORY_CHUNK_VERSION,
      month,
      sessionHistory: (archivedSessions.get(month) ?? []).sort(byStartedAtDesc),
      rewards: (archivedRewards.get(month) ?? []).sort(byCreatedAtDesc),
      appliedRewardSessionIds: archivedIds.get(month) ?? [],
    });
  }

  return {
    main: {
      ...state,
      sessionHistory: mainSessions,
      rewards: mainRewards,
      appliedRewardSessionIds: mainIds,
    },
    months,
  };
}

/** チャンクをメイン状態へ結合する。同一IDはチャンク側を優先する */
export function mergeHistoryChunks(
  state: AppState,
  chunks: readonly HistoryMonthChunk[],
): AppState {
  if (chunks.length === 0) {
    const sortedSessions = [...state.sessionHistory].sort(byStartedAtDesc);
    const sortedRewards = [...state.rewards].sort(byCreatedAtDesc);
    if (
      sortedSessions.length === state.sessionHistory.length &&
      sortedRewards.length === state.rewards.length &&
      sortedSessions.every((session, index) => session === state.sessionHistory[index]) &&
      sortedRewards.every((reward, index) => reward === state.rewards[index])
    ) {
      return state;
    }
    return {
      ...state,
      sessionHistory: sortedSessions,
      rewards: sortedRewards,
    };
  }

  const sessions: WorkSession[] = [];
  const sessionIds = new Set<string>();
  const rewards: RewardRecord[] = [];
  const rewardIds = new Set<string>();
  const appliedRewardSessionIds: string[] = [];
  const appliedIds = new Set<string>();

  for (const chunk of chunks) {
    for (const session of chunk.sessionHistory) {
      if (sessionIds.has(session.id)) continue;
      sessionIds.add(session.id);
      sessions.push(session);
    }
    for (const reward of chunk.rewards) {
      if (rewardIds.has(reward.id)) continue;
      rewardIds.add(reward.id);
      rewards.push(reward);
    }
    for (const id of chunk.appliedRewardSessionIds) {
      if (appliedIds.has(id)) continue;
      appliedIds.add(id);
      appliedRewardSessionIds.push(id);
    }
  }

  for (const session of state.sessionHistory) {
    if (sessionIds.has(session.id)) continue;
    sessionIds.add(session.id);
    sessions.push(session);
  }
  for (const reward of state.rewards) {
    if (rewardIds.has(reward.id)) continue;
    rewardIds.add(reward.id);
    rewards.push(reward);
  }
  for (const id of state.appliedRewardSessionIds) {
    if (appliedIds.has(id)) continue;
    appliedIds.add(id);
    appliedRewardSessionIds.push(id);
  }

  sessions.sort(byStartedAtDesc);
  rewards.sort(byCreatedAtDesc);

  return {
    ...state,
    sessionHistory: sessions,
    rewards,
    appliedRewardSessionIds,
  };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

/** 保存文字列を検証する。壊れたチャンクは null */
export function parseHistoryMonthChunk(raw: string | null): HistoryMonthChunk | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed['version'] !== HISTORY_CHUNK_VERSION) return null;
    const month = parsed['month'];
    if (typeof month !== 'string' || !isHistoryMonthKey(month)) return null;
    const sessionHistory = Array.isArray(parsed['sessionHistory'])
      ? parsed['sessionHistory']
          .filter(isWorkSession)
          .map(normalizeWorkSession)
      : [];
    const rewards = Array.isArray(parsed['rewards'])
      ? parsed['rewards'].filter(isRewardRecord).map(normalizeReward)
      : [];
    const appliedRewardSessionIds = isStringArray(parsed['appliedRewardSessionIds'])
      ? Array.from(new Set(parsed['appliedRewardSessionIds']))
      : [];
    return {
      version: HISTORY_CHUNK_VERSION,
      month,
      sessionHistory,
      rewards,
      appliedRewardSessionIds,
    };
  } catch {
    return null;
  }
}

export function serializeHistoryManifest(months: Iterable<string>): string {
  const manifest: HistoryManifest = {
    version: HISTORY_CHUNK_VERSION,
    months: [...new Set(months)].filter(isHistoryMonthKey).sort(),
  };
  return JSON.stringify(manifest);
}

export function parseHistoryManifest(raw: string | null): HistoryManifest | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    if (parsed['version'] !== HISTORY_CHUNK_VERSION) return null;
    const months = parsed['months'];
    // 一部でも不正な月があれば目次全体を壊れたものとして扱い、
    // 実キーからの復元に切り替える（有効な月の取りこぼしを防ぐ）
    if (!isStringArray(months) || !months.every(isHistoryMonthKey)) return null;
    return {
      version: HISTORY_CHUNK_VERSION,
      months: [...new Set(months)].sort(),
    };
  } catch {
    return null;
  }
}
