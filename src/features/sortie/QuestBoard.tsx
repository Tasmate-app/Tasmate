import { useMemo, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Field, SelectInput } from '../../components/ui/Field';
import { DESTINATIONS } from '../../data/seed';
import {
  formatShortDateLabel,
  formatWeekRange,
  getWeekDates,
  isDateKeyInWeek,
  nextWeekStartKey,
  previousWeekStartKey,
  taskScheduledDateKey,
  toDateKey,
  WEEKDAY_LABELS,
  weekdayNumber,
  weekStartKey,
} from '../../domain/weekly';
import { isRecurringQuest, selectQuestBoardTasks } from '../../domain/questBoard';
import { useAppStore } from '../../stores/appStore';
import { PartyFormation } from './PartyFormation';
import { QuestCreateModal } from './QuestCreateModal';
import { StopwatchStartModal } from './StopwatchStartModal';
import type { QuestBoardView } from './questBoardView';

interface QuestBoardProps {
  view: QuestBoardView;
  onChangeView: (view: QuestBoardView) => void;
}

/** クエスト選択＋出撃準備（タスクをクエストとして扱う） */
export function QuestBoard({ view, onChangeView }: QuestBoardProps) {
  const tasks = useAppStore((s) => s.tasks);
  const characters = useAppStore((s) => s.characters);
  const activeSession = useAppStore((s) => s.activeSession);
  const startSession = useAppStore((s) => s.startSession);
  const deleteTask = useAppStore((s) => s.deleteTask);

  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [destinationId, setDestinationId] = useState(DESTINATIONS[0].id);
  const [characterIds, setCharacterIds] = useState<string[]>(['c-hinata']);
  const [modalOpen, setModalOpen] = useState(false);
  const [stopwatchOpen, setStopwatchOpen] = useState(false);

  const todayKey = toDateKey(new Date());
  const days = useMemo(() => getWeekDates(view.weekStart), [view.weekStart]);
  const board = useMemo(
    () =>
      selectQuestBoardTasks(tasks, view.filter, {
        todayKey,
        showRecurring: view.showRecurring,
      }),
    [tasks, view.filter, view.showRecurring, todayKey],
  );
  const counts = useMemo(() => {
    const options = { todayKey, showRecurring: view.showRecurring };
    return {
      days: Object.fromEntries(
        days.map((day) => {
          const dateKey = toDateKey(day);
          return [
            dateKey,
            selectQuestBoardTasks(tasks, { kind: 'day', dateKey }, options).tasks.length,
          ];
        }),
      ) as Record<string, number>,
      unscheduled: selectQuestBoardTasks(tasks, { kind: 'unscheduled' }, options).tasks.length,
    };
  }, [tasks, days, todayKey, view.showRecurring]);

  const selectedTask = board.tasks.find((t) => t.id === selectedTaskId) ?? board.tasks[0] ?? null;
  const destination = DESTINATIONS.find((d) => d.id === destinationId);
  const startLabel =
    selectedTask?.timerMode === 'stopwatch' ? '計測を開始' : '出撃（作業開始）';
  const canStart = selectedTask !== null && characterIds.length > 0;

  const startSelectedTask = () => {
    if (selectedTask === null || !canStart) return;
    startSession(selectedTask.id, destinationId, characterIds);
  };

  const toggleCharacter = (id: string) => {
    setCharacterIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const changeWeek = (targetWeekStart: string) => {
    const dateKey = isDateKeyInWeek(todayKey, targetWeekStart) ? todayKey : targetWeekStart;
    onChangeView({
      ...view,
      weekStart: targetWeekStart,
      filter: { kind: 'day', dateKey },
    });
  };

  const selectDay = (dateKey: string) => {
    onChangeView({ ...view, filter: { kind: 'day', dateKey } });
  };

  const emptyMessage =
    view.filter.kind === 'unscheduled'
      ? '日程未定のクエストはありません。'
      : 'この日のクエストはありません。';

  return (
    <div className="sortie-board">
      <div className="sortie-grid" id="quest-board">
        <Card title="クエスト選択">
          <div className="btn-row" style={{ marginTop: 0, marginBottom: 12 }}>
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              新しいクエストを作成
            </Button>
            <Button variant="secondary" onClick={() => setStopwatchOpen(true)}>
              ストップウォッチで開始
            </Button>
          </div>

          <div className="quest-board__weeknav">
            <Button
              variant="secondary"
              aria-label="前の週"
              onClick={() => changeWeek(previousWeekStartKey(view.weekStart))}
            >
              ‹
            </Button>
            <Button
              variant="secondary"
              aria-label="次の週"
              onClick={() => changeWeek(nextWeekStartKey(view.weekStart))}
            >
              ›
            </Button>
            <Button variant="secondary" onClick={() => changeWeek(weekStartKey(new Date()))}>
              今週
            </Button>
            <span className="quest-board__range">{formatWeekRange(view.weekStart)}</span>
          </div>

          <div className="quest-board__days" role="tablist" aria-label="日付を選択">
            {days.map((day) => {
              const dateKey = toDateKey(day);
              const selected = view.filter.kind === 'day' && view.filter.dateKey === dateKey;
              const isToday = dateKey === todayKey;
              return (
                <button
                  key={dateKey}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={`${formatShortDateLabel(dateKey)} ${counts.days[dateKey] ?? 0}件`}
                  className={`quest-board__day${selected ? ' is-selected' : ''}${
                    isToday ? ' is-today' : ''
                  }`}
                  onClick={() => selectDay(dateKey)}
                >
                  <span>{WEEKDAY_LABELS[weekdayNumber(day) - 1]}</span>
                  <strong>{day.getDate()}</strong>
                  <span className="quest-board__day-count">{counts.days[dateKey] ?? 0}</span>
                </button>
              );
            })}
          </div>

          <div className="quest-board__filters">
            <button
              type="button"
              aria-pressed={view.filter.kind === 'unscheduled'}
              className={`quest-board__unscheduled${
                view.filter.kind === 'unscheduled' ? ' is-selected' : ''
              }`}
              onClick={() => onChangeView({ ...view, filter: { kind: 'unscheduled' } })}
            >
              日程未定
              <span className="quest-board__day-count">{counts.unscheduled}</span>
            </button>
            <label className="quest-board__toggle">
              <input
                type="checkbox"
                checked={view.showRecurring}
                onChange={(e) =>
                  onChangeView({ ...view, showRecurring: e.target.checked })
                }
              />
              繰り返しを表示
            </label>
          </div>

          {board.hiddenRecurringCount > 0 && (
            <p className="list-item__meta quest-board__hidden">
              繰り返しクエスト {board.hiddenRecurringCount}件を非表示中です。「繰り返しを表示」で確認できます。
            </p>
          )}

          {board.tasks.length === 0 ? (
            <p className="list-item__meta">{emptyMessage}</p>
          ) : (
            <ul className="list quest-list">
              {board.tasks.map((t) => {
                const selected = selectedTask?.id === t.id;
                const stopwatch = t.timerMode === 'stopwatch';
                const dateKey = taskScheduledDateKey(t);
                const overdue = dateKey !== undefined && dateKey < todayKey;
                return (
                  <li key={t.id} className={`list-item quest${selected ? ' is-selected' : ''}`}>
                    <button
                      type="button"
                      className="quest__select"
                      onClick={() => setSelectedTaskId(t.id)}
                      aria-pressed={selected}
                    >
                      <span className="list-item__title">{t.title}</span>
                      <span className="list-item__meta">
                        <Badge>予定</Badge>
                        {isRecurringQuest(t) && <Badge tone="accent">繰り返し</Badge>}
                        {overdue && <Badge tone="warning">期限超過</Badge>}{' '}
                        {dateKey === undefined ? '日程未定' : formatShortDateLabel(dateKey)} /{' '}
                        {t.category}
                        {t.subject !== undefined && t.subject !== '' ? ` / ${t.subject}` : ''} /{' '}
                        {stopwatch
                          ? 'ストップウォッチ（予定時間なし）'
                          : `予定 ${t.estimatedMinutes} 分`}
                      </span>
                      {t.description !== '' && (
                        <span className="list-item__meta">{t.description}</span>
                      )}
                    </button>
                    <div className="btn-row">
                      <Button
                        variant="danger"
                        disabled={activeSession?.taskId === t.id}
                        onClick={() => deleteTask(t.id)}
                      >
                        削除
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="出撃準備">
          {selectedTask === null ? (
            <p className="list-item__meta">クエストを選択すると出撃準備ができます。</p>
          ) : (
            <>
              <p className="list-item__title">{selectedTask.title}</p>
              <p className="list-item__meta">
                {selectedTask.timerMode === 'stopwatch'
                  ? 'ストップウォッチ（予定時間なし）'
                  : `予定 ${selectedTask.estimatedMinutes} 分`}
                {destination !== undefined && ` ／ 派遣先：${destination.name}`}
              </p>
              <Field label="派遣先（探索先）" htmlFor="sortie-destination">
                <SelectInput
                  id="sortie-destination"
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                >
                  {DESTINATIONS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.description}
                    </option>
                  ))}
                </SelectInput>
              </Field>
              {destination !== undefined && (
                <PartyFormation
                  characters={characters}
                  selectedIds={characterIds}
                  destination={destination}
                  onToggle={toggleCharacter}
                />
              )}
              <div className="btn-row sortie-prep__actions">
                <Button disabled={!canStart} onClick={startSelectedTask}>
                  {startLabel}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>

      {selectedTask !== null && (
        <div className="sortie-cta-bar">
          <div className="sortie-cta-bar__info">
            <span className="sortie-cta-bar__label">選択中</span>
            <span className="sortie-cta-bar__title">{selectedTask.title}</span>
          </div>
          <Button disabled={!canStart} onClick={startSelectedTask}>
            {startLabel}
          </Button>
        </div>
      )}

      <QuestCreateModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialDate={view.filter.kind === 'day' ? view.filter.dateKey : ''}
      />
      <StopwatchStartModal open={stopwatchOpen} onClose={() => setStopwatchOpen(false)} />
    </div>
  );
}
