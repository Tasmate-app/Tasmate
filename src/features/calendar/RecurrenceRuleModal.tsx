import { useEffect, useRef, useState, type FormEvent } from 'react';
import { findCategoryByName } from '@tasmate/core';
import { Button } from '../../components/ui/Button';
import { Field, TextArea, TextInput } from '../../components/ui/Field';
import { fieldErrorId } from '../../lib/fieldErrorId';
import { Modal } from '../../components/ui/Modal';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { addMinutesToTime, isValidTime, isValidTimeRange, WEEKDAY_LABELS } from '../../domain/weekly';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';
import { useAppStore } from '../../stores/appStore';
import type { RecurrenceRule, TimerMode } from '../../types/index';
import { CategorySelectFields, type CategorySelection } from '../taxonomy/CategorySelectFields';
import { createDefaultCategorySelection } from '../taxonomy/categorySelection';

interface RecurrenceRuleModalProps {
  rule?: RecurrenceRule;
  onClose: () => void;
}

const ALL_WEEKDAYS = WEEKDAY_LABELS.map((_, index) => index + 1);

const TIMER_MODE_OPTIONS: ReadonlyArray<{ value: TimerMode; label: string }> = [
  { value: 'estimate', label: '予定時間' },
  { value: 'stopwatch', label: 'ストップウォッチ' },
];

/** 繰り返しルールの編集モーダル。過去の完了記録は変更しない */
export function RecurrenceRuleModal({ rule, onClose }: RecurrenceRuleModalProps) {
  const updateRecurrenceRule = useAppStore((s) => s.updateRecurrenceRule);
  const deleteRecurrenceRule = useAppStore((s) => s.deleteRecurrenceRule);
  const categories = useAppStore((s) => s.categories);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>(() =>
    createDefaultCategorySelection(categories),
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [timerMode, setTimerMode] = useState<TimerMode>('estimate');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [hasTime, setHasTime] = useState(true);
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveUntil, setEffectiveUntil] = useState('');
  const [isRoutine, setIsRoutine] = useState(false);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const baselineRef = useRef<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (rule === undefined) {
      baselineRef.current = null;
      return;
    }
    const initialSelection = {
      categoryId:
        rule.categoryId ?? findCategoryByName(categories, rule.category)?.id ?? '',
      subCategoryId: rule.subCategoryId ?? '',
    };
    const initialEstimatedMinutes =
      rule.timerMode === 'stopwatch' ? 25 : rule.estimatedMinutes;
    const initialTimerMode: TimerMode =
      rule.timerMode === 'stopwatch' ? 'stopwatch' : 'estimate';
    const initialDays = [...rule.daysOfWeek];
    const timed =
      rule.timerMode === 'stopwatch'
        ? rule.startTime !== undefined
        : rule.startTime !== undefined && rule.endTime !== undefined;
    const initialStartTime = rule.startTime ?? '18:00';
    const initialEndTime = rule.endTime ?? '19:00';
    const initialEffectiveFrom = rule.effectiveFrom;
    const initialEffectiveUntil = rule.effectiveUntil ?? '';
    const initialIsRoutine = rule.isRoutine === true;
    setTitle(rule.title);
    setDescription(rule.description);
    setSelection(initialSelection);
    setEstimatedMinutes(initialEstimatedMinutes);
    setTimerMode(initialTimerMode);
    setDaysOfWeek(initialDays);
    setHasTime(timed);
    setStartTime(initialStartTime);
    setEndTime(initialEndTime);
    setEffectiveFrom(initialEffectiveFrom);
    setEffectiveUntil(initialEffectiveUntil);
    setIsRoutine(initialIsRoutine);
    setError('');
    setTitleError('');
    baselineRef.current = JSON.stringify({
      title: rule.title,
      description: rule.description,
      categoryId: initialSelection.categoryId,
      subCategoryId: initialSelection.subCategoryId,
      estimatedMinutes: initialEstimatedMinutes,
      timerMode: initialTimerMode,
      daysOfWeek: initialDays,
      hasTime: timed,
      startTime: initialStartTime,
      endTime: initialEndTime,
      effectiveFrom: initialEffectiveFrom,
      effectiveUntil: initialEffectiveUntil,
      isRoutine: initialIsRoutine,
    });
  }, [rule, categories]);

  const isDirty =
    baselineRef.current !== null &&
    baselineRef.current !==
      JSON.stringify({
        title,
        description,
        categoryId: selection.categoryId,
        subCategoryId: selection.subCategoryId,
        estimatedMinutes,
        timerMode,
        daysOfWeek,
        hasTime,
        startTime,
        endTime,
        effectiveFrom,
        effectiveUntil,
        isRoutine,
      });
  const { requestClose, confirmDialog } = useUnsavedChangesGuard(isDirty, onClose);

  if (rule === undefined) return null;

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

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim() === '') {
      setTitleError('予定名を入力してください。');
      titleInputRef.current?.focus();
      return;
    }
    setTitleError('');
    if (daysOfWeek.length === 0) {
      setError('繰り返す曜日を1つ以上選択してください。');
      return;
    }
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
    if (effectiveUntil !== '' && effectiveUntil < effectiveFrom) {
      setError('終了日は開始日以降に設定してください。');
      return;
    }
    updateRecurrenceRule(rule.id, {
      title: title.trim(),
      description: description.trim(),
      category: '',
      categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
      subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      estimatedMinutes: stopwatch ? 0 : estimatedMinutes,
      timerMode: stopwatch ? 'stopwatch' : undefined,
      daysOfWeek,
      startTime: hasTime ? startTime : undefined,
      endTime: hasTime && !stopwatch ? resolvedEndTime : undefined,
      effectiveFrom,
      effectiveUntil: effectiveUntil === '' ? undefined : effectiveUntil,
      isRoutine,
    });
    onClose();
  };

  const handleTimerModeChange = (mode: TimerMode) => {
    setTimerMode(mode);
    if (mode === 'stopwatch') return;
    const minutes = estimatedMinutes >= 1 ? estimatedMinutes : 25;
    setEstimatedMinutes(minutes);
    if (!hasTime) return;
    const derived = addMinutesToTime(startTime, minutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleStartTimeChange = (next: string) => {
    setStartTime(next);
    if (!hasTime || timerMode === 'stopwatch') return;
    const derived = addMinutesToTime(next, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleEstimatedMinutesChange = (next: number) => {
    setEstimatedMinutes(next);
    if (!hasTime || timerMode === 'stopwatch') return;
    const derived = addMinutesToTime(startTime, next);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleHasTimeChange = (checked: boolean) => {
    setHasTime(checked);
    if (!checked || timerMode === 'stopwatch') return;
    const derived = addMinutesToTime(startTime, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const onDelete = () => {
    deleteRecurrenceRule(rule.id);
    onClose();
  };

  return (
    <>
      <Modal open onClose={requestClose} className="calendar-modal" ariaLabel="繰り返し設定を編集">
        <h2>繰り返し設定</h2>
        <p className="list-item__meta">
          変更は今後の予定に適用されます。過去の完了記録と確定済みの週次判定は変更しません。
        </p>
        <form onSubmit={onSubmit} noValidate>
          <Field
            label="予定名（必須）"
            htmlFor="rule-title"
            error={titleError === '' ? undefined : titleError}
          >
            <TextInput
              ref={titleInputRef}
              id="rule-title"
              value={title}
              onChange={(event) => {
                const nextTitle = event.target.value;
                setTitle(nextTitle);
                if (titleError !== '' && nextTitle.trim() !== '') setTitleError('');
              }}
              maxLength={100}
              required
              aria-invalid={titleError === '' ? undefined : true}
              aria-describedby={titleError === '' ? undefined : fieldErrorId('rule-title')}
            />
          </Field>
          <Field label="内容・メモ" htmlFor="rule-desc">
            <TextArea
              id="rule-desc"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
            />
          </Field>
          <CategorySelectFields idPrefix="rule" value={selection} onChange={setSelection} />
          <SegmentedControl
            label="計測方式"
            options={TIMER_MODE_OPTIONS}
            value={timerMode}
            onChange={handleTimerModeChange}
          />
          {timerMode === 'estimate' ? (
            <Field label="予定時間（分）" htmlFor="rule-minutes">
              <TextInput
                id="rule-minutes"
                type="number"
                min={1}
                max={480}
                value={estimatedMinutes}
                onChange={(event) => handleEstimatedMinutesChange(Number(event.target.value))}
              />
            </Field>
          ) : (
            <p className="list-item__meta">
              予定時間なしで登録します。終了時の実作業時間を記録します。
            </p>
          )}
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
              <Field label="開始時刻" htmlFor="rule-start">
                <TextInput
                  id="rule-start"
                  type="time"
                  value={startTime}
                  onChange={(event) => handleStartTimeChange(event.target.value)}
                  required
                />
              </Field>
              {timerMode === 'estimate' && (
                <Field label="終了時刻" htmlFor="rule-end">
                  <TextInput
                    id="rule-end"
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
          <div className="field-row field-row--two">
            <Field label="適用開始日" htmlFor="rule-from">
              <TextInput
                id="rule-from"
                type="date"
                value={effectiveFrom}
                onChange={(event) => setEffectiveFrom(event.target.value)}
                required
              />
            </Field>
            <Field label="適用終了日（任意）" htmlFor="rule-until">
              <TextInput
                id="rule-until"
                type="date"
                value={effectiveUntil}
                onChange={(event) => setEffectiveUntil(event.target.value)}
              />
            </Field>
          </div>

          {error !== '' && <p className="form-error">{error}</p>}

          <div className="btn-row">
            <Button type="submit">保存</Button>
            <Button type="button" variant="secondary" onClick={() => void requestClose()}>
              キャンセル
            </Button>
            <Button type="button" variant="danger" onClick={onDelete}>
              繰り返しを停止
            </Button>
          </div>
        </form>
      </Modal>
      {confirmDialog}
    </>
  );
}
