import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  formatPercent,
  formatWeekRange,
  requiredCompletedTasks,
  summarizeWeek,
  weekStartKey,
} from '../../domain/weekly';
import { useAppStore } from '../../stores/appStore';

/** ホーム下部で今週の進み具合をコンパクトな要約として示し、詳細は計画画面へ導く */
export function HomeOverview() {
  const tasks = useAppStore((s) => s.tasks);
  const progress = useAppStore((s) => s.weeklyProgress);

  const weekStart = weekStartKey(new Date());
  const summary = useMemo(() => summarizeWeek(tasks, weekStart), [tasks, weekStart]);

  const required = requiredCompletedTasks(summary.eligibleTaskCount);
  const remaining = Math.max(0, required - summary.completedTaskCount);
  const rate = Math.min(100, (summary.completionRate ?? 0) * 100);

  return (
    <section className="home-overview" aria-label="今週の進捗">
      <div className="home-overview__head">
        <div className="home-overview__heading">
          <h2>今週の進捗</h2>
          <p className="home-overview__range">{formatWeekRange(weekStart)}</p>
        </div>
        <div className="home-overview__meta">
          <span className="status-chip">連続 {progress.currentStreak}週</span>
          <Link className="home-overview__link" to="/plan">
            計画を見る
          </Link>
        </div>
      </div>

      <div className="home-overview__progress">
        <div className="home-overview__numbers">
          <p>
            <strong>{summary.eligibleCompletedTaskCount}</strong>
            <span>
              {' '}/ {summary.eligibleTaskCount} 件完了
              {summary.routineCompletedTaskCount > 0
                ? `（ルーティン +${summary.routineCompletedTaskCount}）`
                : ''}
            </span>
          </p>
          <strong className="home-overview__rate">{formatPercent(summary.completionRate)}</strong>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <span style={{ width: `${rate}%` }} />
        </div>
        <p className="home-overview__note">
          {summary.eligibleTaskCount === 0
            ? summary.routineCompletedTaskCount > 0
              ? `通常の予定はありません。ルーティン ${summary.routineCompletedTaskCount} 件を完了しました。`
              : '今週の予定はまだありません。計画を立てて最初のクエストを追加しましょう。'
            : remaining === 0
              ? '80%に到達しています。このまま完了数を維持しましょう。'
              : `あと ${remaining} 件完了すると週間達成です（80%基準）。`}
        </p>
      </div>
    </section>
  );
}
