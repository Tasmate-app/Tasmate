import { useMemo } from 'react';
import type { WorkSession } from '@tasmate/types';
import { sessionTotalElapsedSeconds } from '@tasmate/core';
import { useNow } from './useNow';

/**
 * タイマー表示専用の経過秒数。500ms ごとに更新するが、
 * 正規の経過時間は開始時刻を基準に domain 側で算出する。
 */
export function useSessionElapsed(session: WorkSession): number {
  const now = useNow(500, session.state === 'running');
  return useMemo(() => sessionTotalElapsedSeconds(session, now), [session, now]);
}
