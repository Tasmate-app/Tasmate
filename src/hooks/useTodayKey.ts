import { useEffect, useState } from 'react';
import { toDateKey } from '../domain/weekly';

const CHECK_INTERVAL_MS = 60_000;

/**
 * ローカル日付のキーを保持し、日付が変わったときだけ更新するフック。
 * 単純な useMemo では日跨ぎに追随できず、毎レンダー計算すると
 * 依存する集計の memo が無関係な再レンダーで破棄されるため。
 */
export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    const update = () => {
      const next = toDateKey(new Date());
      setTodayKey((current) => (current === next ? current : next));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') update();
    };

    const timer = window.setInterval(update, CHECK_INTERVAL_MS);
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return todayKey;
}
