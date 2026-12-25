import type { WorkSession } from '@tasmate/types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { MATERIAL_NAMES } from '../../domain/constants';
import { formatElapsed } from '../../domain/session';
import { CHARACTER_DEFINITIONS, DESTINATIONS } from '../../data/seed';
import { DestinationMaterialHint } from '../../components/game/DestinationMaterialHint';
import { useConfirm } from '../../hooks/useConfirm';
import { useSessionElapsed } from '../../hooks/useSessionElapsed';
import { useAppStore } from '../../stores/appStore';

interface ActiveSortieProps {
  onFinished: (rewardId: string | null) => void;
}

interface SortieTimerProps {
  session: WorkSession;
  stopwatch: boolean;
  estimatedMinutes: number;
}

function SortieTimerDisplay({ session, stopwatch, estimatedMinutes }: SortieTimerProps) {
  const elapsed = useSessionElapsed(session);
  const remaining = Math.max(0, estimatedMinutes * 60 - elapsed);
  return (
    <>
      <p className="timer-display" aria-live="polite">
        {formatElapsed(elapsed)}
      </p>
      {!stopwatch && <p className="list-item__meta">残り {formatElapsed(remaining)}</p>}
    </>
  );
}

function SortieProgressDisplay({ session, stopwatch, estimatedMinutes }: SortieTimerProps) {
  const elapsed = useSessionElapsed(session);
  const estimatedTotal = estimatedMinutes * 60;
  const remaining = Math.max(0, estimatedTotal - elapsed);
  const progress = estimatedTotal > 0 ? Math.min(1, elapsed / estimatedTotal) : 0;

  if (stopwatch) {
    return (
      <p className="list-item__meta">
        ストップウォッチで計測中 — 累計 {formatElapsed(elapsed)}（予定時間なし）
      </p>
    );
  }

  return (
    <>
      <div
        className="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-label="予定時間に対する進行状況"
      >
        <div
          className="progress__bar"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
      <p className="list-item__meta">
        予定 {estimatedMinutes} 分 に対して {Math.floor(elapsed / 60)} 分経過（
        {Math.round(progress * 100)}%）／ 残り {formatElapsed(remaining)}
      </p>
    </>
  );
}

/** 作業中（タイマー・現在のクエスト・探索の進行状況を明確に表示） */
export function ActiveSortie({ onFinished }: ActiveSortieProps) {
  const activeSession = useAppStore((s) => s.activeSession);
  const tasks = useAppStore((s) => s.tasks);
  const facilities = useAppStore((s) => s.facilities);
  const pauseSession = useAppStore((s) => s.pauseSession);
  const resumeSession = useAppStore((s) => s.resumeSession);
  const finishSession = useAppStore((s) => s.finishSession);
  const interruptSession = useAppStore((s) => s.interruptSession);
  const cancelSession = useAppStore((s) => s.cancelSession);
  const { confirm, confirmDialog } = useConfirm();

  if (activeSession === null) return null;

  const task = tasks.find((t) => t.id === activeSession.taskId);
  const destination = DESTINATIONS.find((d) => d.id === activeSession.destinationId);
  const stopwatch = activeSession.timerMode === 'stopwatch';
  const estimatedMinutes = task?.estimatedMinutes ?? 25;
  const runningFacilities = facilities.filter((f) => f.enabled);
  const dispatchedNames = activeSession.assignedCharacterIds.map(
    (id) => CHARACTER_DEFINITIONS.find((d) => d.id === id)?.name ?? id,
  );

  const handleFinish = () => {
    const rewardId = finishSession();
    onFinished(rewardId);
  };

  const handleInterrupt = () => {
    const rewardId = interruptSession();
    onFinished(rewardId);
  };

  const handleCancel = async () => {
    const ok = await confirm({
      title: '出撃を取り消す',
      message: '作業記録と報酬は保存されません。取り消しますか？',
      confirmLabel: '取り消す',
      cancelLabel: '続ける',
      tone: 'danger',
    });
    if (ok) cancelSession();
  };

  return (
    <>
      <div className="sortie-grid">
        <Card title="作業中">
        <p className="list-item__title">{task?.title ?? '(削除されたタスク)'}</p>
        <p className="list-item__meta">
          派遣先：{destination?.name} / 開始：
          {new Date(activeSession.startedAt).toLocaleTimeString('ja-JP')}
          {stopwatch ? ' / ストップウォッチ（予定時間なし）' : ''}
        </p>
        <p>
          {activeSession.state === 'running' ? (
            <Badge tone="running">
              <span className="pulse-dot" aria-hidden="true" /> 作業中
            </Badge>
          ) : (
            <Badge tone="paused">一時停止中</Badge>
          )}
        </p>
        <SortieTimerDisplay
          session={activeSession}
          stopwatch={stopwatch}
          estimatedMinutes={estimatedMinutes}
        />
        <div className="sortie-actions">
          <div className="btn-row">
            {activeSession.state === 'running' ? (
              <Button variant="secondary" onClick={pauseSession}>
                一時停止
              </Button>
            ) : (
              <Button onClick={resumeSession}>再開</Button>
            )}
            <Button onClick={handleFinish}>完了</Button>
          </div>
          <div className="btn-row">
            <Button variant="secondary" onClick={handleInterrupt}>
              中断
            </Button>
            <Button variant="danger" onClick={handleCancel}>
              取り消し（記録なし）
            </Button>
          </div>
        </div>
      </Card>

      <Card title="探索の進行状況">
        <p className="list-item__meta">
          {destination?.name} — {destination?.description}
        </p>
        <SortieProgressDisplay
          session={activeSession}
          stopwatch={stopwatch}
          estimatedMinutes={estimatedMinutes}
        />
        <p className="list-item__meta">派遣中：{dispatchedNames.join('、')}</p>
        <p className="list-item__meta">
          稼働中の施設：{runningFacilities.length} 件
          {runningFacilities.length > 0 && '（作業中に生産が進行）'}
        </p>
        {destination !== undefined && (
          <>
            <p className="list-item__meta">
              入手可能なかけら：
              {Object.entries(destination.availableMaterials).map(([id, ratio]) => (
                <span key={id}>
                  {' '}
                  {MATERIAL_NAMES[id] ?? id}（{(Number(ratio) * 100).toFixed(0)}%）
                </span>
              ))}
            </p>
            <DestinationMaterialHint destination={destination} />
          </>
        )}
        </Card>
      </div>
      {confirmDialog}
    </>
  );
}
