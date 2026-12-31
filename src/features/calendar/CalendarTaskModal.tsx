import { useEffect, useRef, useState, type FormEvent } from 'react';
import { findCategoryByName } from '@tasmate/core';
import { Button } from '../../components/ui/Button';
import { Field, TextArea, TextInput } from '../../components/ui/Field';
import { fieldErrorId } from '../../lib/fieldErrorId';
import { Modal } from '../../components/ui/Modal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';
import {
  addMinutesToTime,
  isValidTime,
  isValidTimeRange,
  parseDateKey,
  weekdayNumber,
  WEEKDAY_LABELS,
} from '../../domain/weekly';
import { useAppStore } from '../../stores/appStore';
import type { Task, TimerMode } from '../../types/index';
import { CategorySelectFields, type CategorySelection } from '../taxonomy/CategorySelectFields';
import { createDefaultCategorySelection } from '../taxonomy/categorySelection';

const TIMER_MODE_OPTIONS: ReadonlyArray<{ value: TimerMode; label: string }> = [
  { value: 'estimate', label: '予定時間' },
  { value: 'stopwatch', label: 'ストップウォッチ' },
];

const ALL_WEEKDAYS = WEEKDAY_LABELS.map((_, index) => index + 1);

interface CalendarTaskModalProps {
  open: boolean;
  initialDate: string;
  task?: Task;
  onClose: () => void;
}

interface CalendarFormSnapshot {
  title: string;
  description: string;
  categoryId: string;
  subCategoryId: string;
  estimatedMinutes: number;
  timerMode: TimerMode;
  date: string;
  hasTime: boolean;
  startTime: string;
  endTime: string;
  isRoutine: boolean;
  repeat?: boolean;
  daysOfWeek?: number[];
}

/** 週間カレンダーの予定作成・編集モーダル */
export function CalendarTaskModal({ open, initialDate, task, onClose }: CalendarTaskModalProps) {
  const createTask = useAppStore((s) => s.createTask);
  const updateTask = useAppStore((s) => s.updateTask);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const failQuest = useAppStore((s) => s.failQuest);
  const createRecurrenceRule = useAppStore((s) => s.createRecurrenceRule);
  const categories = useAppStore((s) => s.categories);
  const baselineRef = useRef<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>(() =>
    createDefaultCategorySelection(categories),
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [timerMode, setTimerMode] = useState<TimerMode>('estimate');
  const [date, setDate] = useState(initialDate);
  const [hasTime, setHasTime] = useState(false);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [repeat, setRepeat] = useState(false);
  const [isRoutine, setIsRoutine] = useState(false);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  const isEdit = task !== undefined;

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    if (task !== undefined) {
      const initialSelection = {
        categoryId:
          task.categoryId ?? findCategoryByName(categories, task.category)?.id ?? '',
        subCategoryId: task.subCategoryId ?? '',
      };
      const initialEstimatedMinutes =
        task.timerMode === 'stopwatch' ? 25 : task.estimatedMinutes;
      const initialDateValue = task.scheduledDate ?? initialDate;
      const initialStartTime = task.startTime ?? '18:00';
      const initialEndTime = task.endTime ?? '19:00';
      const initialTimerMode: TimerMode =
        task.timerMode === 'stopwatch' ? 'stopwatch' : 'estimate';
      const timed =
        task.timerMode === 'stopwatch'
          ? task.startTime !== undefined
          : task.startTime !== undefined && task.endTime !== undefined;
      setTitle(task.title);
      setDescription(task.description);
      setSelection(initialSelection);
      setEstimatedMinutes(initialEstimatedMinutes);
      setDate(initialDateValue);
      setHasTime(timed);
      setStartTime(initialStartTime);
      setEndTime(initialEndTime);
      setTimerMode(initialTimerMode);
      setRepeat(false);
      setIsRoutine(false);
      baselineRef.current = JSON.stringify({
        title: task.title,
        description: task.description,
        categoryId: initialSelection.categoryId,
        subCategoryId: initialSelection.subCategoryId,
        estimatedMinutes: initialEstimatedMinutes,
        timerMode: initialTimerMode,
        date: initialDateValue,
        hasTime: timed,
        startTime: initialStartTime,
        endTime: initialEndTime,
        isRoutine: false,
      } satisfies CalendarFormSnapshot);
    } else {
      const defaultSelection = createDefaultCategorySelection(categories);
      const initialStartTime = '18:00';
      const initialEndTime = addMinutesToTime(initialStartTime, 25) ?? '18:25';
      const initialDays = [weekdayNumber(parseDateKey(initialDate))];
      setTitle('');
      setDescription('');
      setSelection(defaultSelection);
      setEstimatedMinutes(25);
      setTimerMode('estimate');
      setDate(initialDate);
      setHasTime(false);
      setStartTime(initialStartTime);
      setEndTime(initialEndTime);
      setRepeat(false);
      setIsRoutine(false);
      setDaysOfWeek(initialDays);
      baselineRef.current = JSON.stringify({
        title: '',
        description: '',
        categoryId: defaultSelection.categoryId,
        subCategoryId: defaultSelection.subCategoryId,
        estimatedMinutes: 25,
        timerMode: 'estimate',
        date: initialDate,
        hasTime: false,
        startTime: initialStartTime,
        endTime: initialEndTime,
        isRoutine: false,
        repeat: false,
        daysOfWeek: initialDays,
      } satisfies CalendarFormSnapshot);
    }
    setError('');
    setTitleError('');
  }, [open, task, initialDate, categories]);

  const snapshot: CalendarFormSnapshot = {
    title,
    description,
    categoryId: selection.categoryId,
    subCategoryId: selection.subCategoryId,
    estimatedMinutes,
    timerMode,
    date,
    hasTime,
    startTime,
    endTime,
    isRoutine,
    ...(isEdit ? {} : { repeat, daysOfWeek }),
  };
  const isDirty =
    baselineRef.current !== null && baselineRef.current !== JSON.stringify(snapshot);
  const { confirm, confirmDialog, requestClose } = useUnsavedChangesGuard(isDirty, onClose);

  if (!open) return null;

  const toggleDay = (day: number) => {
    setDaysOfWeek((previous) =>
      previous.includes(day) ? previous.filter((value) => value !== day) : [...previous, day].sort(),
    );
  };

  const allDaysSelected = daysOfWeek.length === ALL_WEEKDAYS.length;

  const toggleAllDays = () => {
    setDaysOfWeek((previous) =>
      previous.length === ALL_WEEKDAYS.length ? [] : [...ALL_WEEKDAYS],
    );
  };

  const handleTimerModeChange = (mode: TimerMode) => {
    setTimerMode(mode);
    if (mode === 'stopwatch') return;
    const minutes = estimatedMinutes >= 1 ? estimatedMinutes : 25;
    setEstimatedMinutes(minutes);
    if (hasTime) {
      const derived = addMinutesToTime(startTime, minutes);
      if (derived !== undefined) setEndTime(derived);
    }
  };

  const handleStartTimeChange = (next: string) => {
    setStartTime(next);
    if (timerMode !== 'estimate' || !hasTime) return;
    const derived = addMinutesToTime(next, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleEstimatedMinutesChange = (next: number) => {
    setEstimatedMinutes(next);
    if (!hasTime) return;
    const derived = addMinutesToTime(startTime, next);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleHasTimeChange = (checked: boolean) => {
    setHasTime(checked);
    if (!checked || timerMode !== 'estimate') return;
    const derived = addMinutesToTime(startTime, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '') {
      setTitleError('予定名を入力してください。');
      titleInputRef.current?.focus();
      return;
    }
    setTitleError('');
    const stopwatch = timerMode === 'stopwatch';
    let resolvedEndTime = stopwatch ? undefined : endTime;
    if (hasTime) {
      if (!isValidTime(startTime)) {
        setError('開始時刻を HH:mm 形式で入力してください。');
        return;
      }
      if (!stopwatch) {
        if (!Number.isFinite(estimatedMinutes) || estimatedMinutes < 1) {
          setError('予定時間は1分以上で入力してください。');
          return;
        }
        const derived = addMinutesToTime(startTime, estimatedMinutes);
        if (derived === undefined) {
          setError(
            '予定時間が長すぎて終了時刻が翌日になります。開始時刻か予定時間を調整してください。',
          );
          return;
        }
        if (endTime.trim() === '') resolvedEndTime = derived;
        if (!isValidTimeRange(startTime, resolvedEndTime)) {
          setError('終了時刻は開始時刻より後に設定してください。');
          return;
        }
      }
    }
    if (!isEdit && repeat && daysOfWeek.length === 0) {
      setError('繰り返す曜日を1つ以上選択してください。');
      return;
    }
    const schedule = {
      scheduledDate: date,
      startTime: hasTime ? startTime : undefined,
      endTime: hasTime && !stopwatch ? resolvedEndTime : undefined,
    };
    const input = {
      title: title.trim(),
      description: description.trim(),
      category: '',
      categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
      subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      estimatedMinutes: stopwatch ? 0 : estimatedMinutes,
      timerMode: stopwatch ? ('stopwatch' as const) : undefined,
      ...schedule,
    };

    if (task !== undefined) {
      if (!updateTask(task.id, input)) {
        setError('日付または時刻が正しくないため保存できませんでした。');
        return;
      }
    } else if (repeat) {
      createRecurrenceRule({
        title,
        description,
        category: '',
        categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
        subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
        estimatedMinutes: stopwatch ? 0 : estimatedMinutes,
        timerMode: stopwatch ? ('stopwatch' as const) : undefined,
        daysOfWeek,
        startTime: hasTime ? startTime : undefined,
        endTime: hasTime && !stopwatch ? resolvedEndTime : undefined,
        effectiveFrom: date,
        isRoutine,
      });
    } else {
      createTask(input);
    }
    onClose();
  };

  const onDelete = () => {
    if (task === undefined) return;
    if (!deleteTask(task.id)) {
      setError('この予定は削除できませんでした。進行中の場合はタイマーを終了してから操作してください。');
      return;
    }
    onClose();
  };

  const onFail = async () => {
    if (task === undefined) return;
    const ok = await confirm({
      title: 'クエストを失敗にする',
      message: `「${task.title}」を失敗にします。再開できなくなります。確定済みの報酬と作業履歴は保持されます。`,
      confirmLabel: '失敗にする',
      cancelLabel: '戻る',
      tone: 'danger',
    });
    if (!ok) return;
    failQuest(task.id);
    onClose();
  };

  return (
    <>
      <Modal
        open
        onClose={requestClose}
        className="calendar-modal"
        ariaLabel={isEdit ? '予定を編集' : '予定を追加'}
      >
        <h2>{isEdit ? '予定を編集' : '予定を追加'}</h2>
        {task?.recurrenceId !== undefined && (
          <p className="list-item__meta">
            この予定は繰り返しルールから生成されています。ここでの変更は今回の予定だけに適用されます。
          </p>
        )}
        <form onSubmit={onSubmit} noValidate>
          <Field
            label="予定名（必須）"
            htmlFor="calendar-title"
            error={titleError === '' ? undefined : titleError}
          >
            <TextInput
              ref={titleInputRef}
              id="calendar-title"
              value={title}
              onChange={(event) => {
                const nextTitle = event.target.value;
                setTitle(nextTitle);
                if (titleError !== '' && nextTitle.trim() !== '') setTitleError('');
              }}
              placeholder="例：英語の長文読解"
              maxLength={100}
              required
              aria-invalid={titleError === '' ? undefined : true}
              aria-describedby={
                titleError === '' ? undefined : fieldErrorId('calendar-title')
              }
            />
          </Field>
          <Field label="内容・メモ" htmlFor="calendar-desc">
            <TextArea
              id="calendar-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
            />
          </Field>
          <CategorySelectFields idPrefix="calendar" value={selection} onChange={setSelection} />
          <SegmentedControl
            label="計測方式"
            options={TIMER_MODE_OPTIONS}
            value={timerMode}
            onChange={handleTimerModeChange}
          />
          {timerMode === 'stopwatch' && (
            <p className="list-item__meta">
              予定時間なしで登録します。終了時の実作業時間を記録します。
            </p>
          )}
          <div className={timerMode === 'estimate' ? 'field-row field-row--two' : undefined}>
            <Field label="予定日" htmlFor="calendar-date">
              <TextInput
                id="calendar-date"
                type="date"
                value={date}
                onChange={(event) => {
                  const nextDate = event.target.value;
                  setDate(nextDate);
                  if (!isEdit && repeat && daysOfWeek.length === 1 && nextDate !== '') {
                    setDaysOfWeek([weekdayNumber(parseDateKey(nextDate))]);
                  }
                }}
                required
              />
            </Field>
            {timerMode === 'estimate' && (
              <Field label="予定時間（分）" htmlFor="calendar-minutes">
                <TextInput
                  id="calendar-minutes"
                  type="number"
                  min={1}
                  max={480}
                  value={estimatedMinutes}
                  onChange={(event) => handleEstimatedMinutesChange(Number(event.target.value))}
                />
              </Field>
            )}
          </div>
          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={hasTime}
              onChange={(event) => handleHasTimeChange(event.target.checked)}
            />
            {timerMode === 'stopwatch' ? '開始時刻を指定する' : '開始・終了時刻を指定する'}
          </label>
          {hasTime && (
            <div className={timerMode === 'estimate' ? 'field-row field-row--two' : undefined}>
              <Field label="開始時刻" htmlFor="calendar-start">
                <TextInput
                  id="calendar-start"
                  type="time"
                  value={startTime}
                  onChange={(event) => handleStartTimeChange(event.target.value)}
                  required
                />
              </Field>
              {timerMode === 'estimate' && (
                <Field label="終了時刻" htmlFor="calendar-end">
                  <TextInput
                    id="calendar-end"
                    type="time"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                  />
                </Field>
              )}
            </div>
          )}

          {hasTime && timerMode === 'estimate' && (
            <p className="list-item__meta">
              開始時刻と予定時間から終了時刻を自動計算します。終了時刻は手動で変更できます。
            </p>
          )}

          {hasTime && timerMode === 'stopwatch' && (
            <p className="list-item__meta">
              開始時刻のみ指定できます。終了時刻は作業終了時に実作業時間として記録します。
            </p>
          )}

          {!isEdit && (
            <>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={repeat}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setRepeat(checked);
                    if (checked && daysOfWeek.length <= 1 && date !== '') {
                      setDaysOfWeek([weekdayNumber(parseDateKey(date))]);
                    }
                  }}
                />
                毎週くり返す
              </label>
              {repeat && (
                <>
                  <label className="checkbox-inline">
                    <input
                      type="checkbox"
                      checked={isRoutine}
                      onChange={(event) => setIsRoutine(event.target.checked)}
                    />
                    ルーティン（任意参加）
                  </label>
                  {isRoutine && (
                    <p className="list-item__meta">
                      予定日を過ぎて未着手の予定は自動で片付けられ、週次達成の分母には含まれません。
                      完了時は通常より少ない報酬になります。
                    </p>
                  )}
                </>
              )}
              {repeat && (
                <div className="field">
                  <span className="field__label">繰り返す曜日</span>
                  <div className="weekday-picker" role="group" aria-label="繰り返す曜日">
                    <button
                      type="button"
                      className={`weekday-pill weekday-pill--all${allDaysSelected ? ' is-selected' : ''}`}
                      aria-pressed={allDaysSelected}
                      title={allDaysSelected ? '全曜日の選択を解除' : '全曜日を選択'}
                      onClick={toggleAllDays}
                    >
                      すべて
                    </button>
                    {WEEKDAY_LABELS.map((label, index) => {
                      const day = index + 1;
                      const selected = daysOfWeek.includes(day);
                      return (
                        <button
                          key={label}
                          type="button"
                          className={`weekday-pill${selected ? ' is-selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => toggleDay(day)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {error !== '' && <p className="form-error">{error}</p>}

          <div className="btn-row">
            <Button type="submit">{isEdit ? '保存' : '予定を追加'}</Button>
            <Button type="button" variant="secondary" onClick={() => void requestClose()}>
              キャンセル
            </Button>
            {(task?.status === 'planned' || task?.status === 'interrupted') && (
              <Button type="button" variant="danger" onClick={onFail}>
                この予定を失敗にする
              </Button>
            )}
            {isEdit && (
              <Button type="button" variant="danger" onClick={onDelete}>
                この予定を削除
              </Button>
            )}
          </div>
        </form>
      </Modal>
      {confirmDialog}
    </>
  );
}
