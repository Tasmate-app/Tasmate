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
import { Button } from '../../components/ui/Button';

interface HomeHeroProps {
  onAddQuest: () => void;
  onStartStopwatch: () => void;
}

/** ホーム上部の「今日の作戦」。Native のヒーローと同じく週の進捗と主要操作をまとめる */
export function HomeHero({ onAddQuest, onStartStopwatch }: HomeHeroProps) {
  const tasks = useAppStore((s) => s.tasks);

  const weekStart = weekStartKey(new Date());
  const summary = useMemo(() => summarizeWeek(tasks, weekStart), [tasks, weekStart]);

  const required = requiredCompletedTasks(summary.eligibleTaskCount);
  const remaining = Math.max(0, required - summary.completedTaskCount);
  const rate = Math.min(100, (summary.completionRate ?? 0) * 100);
  const note =
    summary.eligibleTaskCount === 0
      ? summary.routineCompletedTaskCount > 0
        ? `通常の予定はありません。ルーティン ${summary.routineCompletedTaskCount} 件を完了しました。`
        : '今週の予定はまだありません。計画を立てて最初のクエストを追加しましょう。'
      : remaining === 0
        ? '80%に到達しています。このまま完了数を維持しましょう。'
        : `あと ${remaining} 件完了すると週間達成です（80%基準）。`;

  return (
    <section className="home-hero" aria-label="今日の作戦">
      <div className="home-hero__head">
        <div className="home-hero__heading">
          <h2 className="home-hero__title">今日の作戦</h2>
          <p className="home-hero__range">{formatWeekRange(weekStart)}</p>
        </div>
        <Link className="home-hero__link" to="/plan">
          計画を見る
        </Link>
      </div>

      <section className="home-hero__progress" aria-label="今週の進捗">
        <div className="home-hero__progress-head">
          <span className="home-hero__progress-label">今週の進捗</span>
          <span className="home-hero__progress-value">
            {summary.eligibleCompletedTaskCount} / {summary.eligibleTaskCount}件
            <strong>{formatPercent(summary.completionRate)}</strong>
          </span>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <span style={{ width: `${rate}%` }} />
        </div>
        <p className="home-hero__note">{note}</p>
      </section>

      <div className="home-hero__actions">
        <Button variant="secondary" onClick={onAddQuest}>
          ＋ クエストを追加
        </Button>
        <Button variant="secondary" onClick={onStartStopwatch}>
          ⏱ 即時開始
        </Button>
      </div>
    </section>
  );
}
