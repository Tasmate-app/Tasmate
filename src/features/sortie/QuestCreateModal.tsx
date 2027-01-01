import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Field, TextArea, TextInput } from '../../components/ui/Field';
import { fieldErrorId } from '../../lib/fieldErrorId';
import { Modal } from '../../components/ui/Modal';
import { ModalHeader } from '../../components/ui/ModalHeader';
import { SegmentedControl } from '../../components/ui/SegmentedControl';
import { toDateKey } from '../../domain/weekly';
import { useUnsavedChangesGuard } from '../../hooks/useUnsavedChangesGuard';
import { useAppStore } from '../../stores/appStore';
import type { TimerMode } from '../../types/index';
import { CategorySelectFields, type CategorySelection } from '../taxonomy/CategorySelectFields';
import { createDefaultCategorySelection } from '../taxonomy/categorySelection';

const TIMER_MODE_OPTIONS: ReadonlyArray<{ value: TimerMode; label: string }> = [
  { value: 'estimate', label: '予定時間' },
  { value: 'stopwatch', label: 'ストップウォッチ' },
];

interface QuestFormSnapshot {
  title: string;
  description: string;
  categoryId: string;
  subCategoryId: string;
  estimatedMinutes: number;
  timerMode: TimerMode;
  scheduledDate: string;
}

function serializeSnapshot(snapshot: QuestFormSnapshot): string {
  return JSON.stringify(snapshot);
}

interface QuestCreateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  /** 予定日の初期値。未指定なら今日 */
  initialDate?: string;
}

/** クエスト（タスク）作成モーダル。一覧とは独立したパネルで表示する */
export function QuestCreateModal({
  open,
  onClose,
  onCreated,
  initialDate,
}: QuestCreateModalProps) {
  const createTask = useAppStore((s) => s.createTask);
  const categories = useAppStore((s) => s.categories);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>(() =>
    createDefaultCategorySelection(categories),
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(25);
  const [timerMode, setTimerMode] = useState<TimerMode>('estimate');
  const [scheduledDate, setScheduledDate] = useState(
    () => initialDate ?? toDateKey(new Date()),
  );
  const [titleError, setTitleError] = useState('');
  const baselineRef = useRef<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    const defaultSelection = createDefaultCategorySelection(useAppStore.getState().categories);
    const nextDate = initialDate ?? toDateKey(new Date());
    setTitle('');
    setDescription('');
    setSelection(defaultSelection);
    setEstimatedMinutes(25);
    setTimerMode('estimate');
    setScheduledDate(nextDate);
    setTitleError('');
    baselineRef.current = serializeSnapshot({
      title: '',
      description: '',
      categoryId: defaultSelection.categoryId,
      subCategoryId: defaultSelection.subCategoryId,
      estimatedMinutes: 25,
      timerMode: 'estimate',
      scheduledDate: nextDate,
    });
  }, [open, initialDate]);

  const currentSnapshot = serializeSnapshot({
    title,
    description,
    categoryId: selection.categoryId,
    subCategoryId: selection.subCategoryId,
    estimatedMinutes,
    timerMode,
    scheduledDate,
  });
  const isDirty = baselineRef.current !== null && baselineRef.current !== currentSnapshot;
  const { requestClose, confirmDialog } = useUnsavedChangesGuard(isDirty, onClose);

  if (!open) return null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim() === '') {
      setTitleError('クエスト名を入力してください。');
      titleInputRef.current?.focus();
      return;
    }
    setTitleError('');
    createTask({
      title,
      description,
      category: '',
      categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
      subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      estimatedMinutes: timerMode === 'stopwatch' ? 0 : estimatedMinutes,
      timerMode: timerMode === 'stopwatch' ? 'stopwatch' : undefined,
      scheduledDate: scheduledDate === '' ? undefined : scheduledDate,
    });
    setTitle('');
    setDescription('');
    setSelection({ categoryId: selection.categoryId, subCategoryId: '' });
    setEstimatedMinutes(25);
    setTimerMode('estimate');
    onCreated?.();
    onClose();
  };

  return (
    <>
      <Modal open onClose={requestClose} ariaLabel="新しいクエストを作成">
        <ModalHeader
          title="新しいクエスト"
          subtitle="現実で取り組む内容をクエストとして登録します。"
          onClose={() => void requestClose()}
        />
        <form onSubmit={onSubmit} noValidate>
          <Field
            label="クエスト名（必須）"
            htmlFor="quest-title"
            error={titleError === '' ? undefined : titleError}
          >
            <TextInput
              ref={titleInputRef}
              id="quest-title"
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (titleError !== '' && nextTitle.trim() !== '') setTitleError('');
              }}
              placeholder="例：数学の問題集 p.40-50"
              maxLength={100}
              required
              aria-invalid={titleError === '' ? undefined : true}
              aria-describedby={
                titleError === '' ? undefined : fieldErrorId('quest-title')
              }
            />
          </Field>
          <Field label="内容・メモ" htmlFor="quest-desc">
            <TextArea
              id="quest-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="例：関数の応用問題を解く"
              maxLength={500}
            />
          </Field>
          <CategorySelectFields idPrefix="quest" value={selection} onChange={setSelection} />
          <Field label="予定日" htmlFor="quest-date">
            <TextInput
              id="quest-date"
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
            />
          </Field>
          <SegmentedControl
            label="計測方式"
            options={TIMER_MODE_OPTIONS}
            value={timerMode}
            onChange={setTimerMode}
          />
          {timerMode === 'stopwatch' ? (
            <p className="list-item__meta">
              予定時間なしで登録します。終了時の実作業時間を記録します。
            </p>
          ) : (
            <Field label="予定時間（分）" htmlFor="quest-estimated">
              <TextInput
                id="quest-estimated"
                type="number"
                min={1}
                max={480}
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              />
            </Field>
          )}
          <div className="btn-row">
            <Button type="submit">クエストを追加</Button>
            <Button type="button" variant="secondary" onClick={() => void requestClose()}>
              閉じる
            </Button>
          </div>
        </form>
      </Modal>
      {confirmDialog}
    </>
  );
}
