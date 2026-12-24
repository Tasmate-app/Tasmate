import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useConfirm } from '../../hooks/useConfirm';
import { useAppStore } from '../../stores/appStore';

/** タスク一覧 */
export function TaskList() {
  const tasks = useAppStore((s) => s.tasks);
  const activeSession = useAppStore((s) => s.activeSession);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const failQuest = useAppStore((s) => s.failQuest);
  const { confirm, confirmDialog } = useConfirm();
  const visibleTasks = tasks.filter((task) => task.archivedAt === undefined);

  if (visibleTasks.length === 0) {
    return (
      <Card title="タスク一覧">
        <p className="list-item__meta">タスクはまだありません。上のフォームから作成してください。</p>
      </Card>
    );
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'active':
        return '進行中';
      case 'interrupted':
        return '中断中';
      case 'completed':
        return '完了済み';
      case 'cancelled':
        return '取消';
      case 'failed':
        return '失敗';
      default:
        return '予定';
    }
  };

  const handleFail = async (taskId: string, title: string) => {
    const ok = await confirm({
      title: 'クエストを失敗にする',
      message: `「${title}」を失敗にします。再開できなくなります。確定済みの報酬と作業履歴は保持されます。`,
      confirmLabel: '失敗にする',
      cancelLabel: '戻る',
      tone: 'danger',
    });
    if (ok) failQuest(taskId);
  };

  return (
    <>
      <Card title="タスク一覧">
        <ul className="list">
          {visibleTasks.map((t) => (
            <li key={t.id} className="list-item">
              <div className="list-item__title">{t.title}</div>
              <div className="list-item__meta">
                <Badge
                  tone={
                    t.status === 'active'
                      ? 'running'
                      : t.status === 'interrupted'
                        ? 'paused'
                        : t.status === 'failed'
                          ? 'danger'
                          : undefined
                  }
                >
                  {statusLabel(t.status)}
                </Badge>{' '}
                {t.category}
                {t.subject !== undefined && t.subject !== '' ? ` / ${t.subject}` : ''} /{' '}
                {t.timerMode === 'stopwatch'
                  ? 'ストップウォッチ（予定時間なし）'
                  : `予定 ${t.estimatedMinutes} 分`}
              </div>
              {t.description !== '' && <div className="list-item__meta">{t.description}</div>}
              <div className="btn-row">
                {(t.status === 'planned' || t.status === 'interrupted') && (
                  <Button
                    variant="danger"
                    disabled={activeSession?.taskId === t.id}
                    onClick={() => handleFail(t.id, t.title)}
                  >
                    失敗にする
                  </Button>
                )}
                <Button
                  variant="danger"
                  disabled={activeSession?.taskId === t.id}
                  onClick={() => deleteTask(t.id)}
                >
                  削除
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      {confirmDialog}
    </>
  );
}
