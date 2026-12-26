import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { Task, TimerMode } from '@tasmate/types';
import {
  activeCategories,
  addMinutesToTime,
  combineDateAndTime,
  findCategoryByName,
  isValidDateKey,
  isValidTime,
  isValidTimeRange,
  taskScheduledDateKey,
  toDateKey,
  addDaysToKey,
} from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useLargeText } from '../../hooks/useLargeText';
import { FormField, GameButton, GameTextInput, ModalSheet, SegmentedControl } from '../../ui';
import { CategoryPicker, type CategorySelection } from '../taxonomy/CategoryPicker';
import { colors, typography, radius, spacing } from '../../theme/tokens';

const TIMER_MODE_OPTIONS = [
  { value: 'estimate', label: '予定時間' },
  { value: 'stopwatch', label: 'ストップウォッチ' },
];

interface TaskEditorModalProps {
  open: boolean;
  task?: Task;
  initialDate?: string;
  onClose: () => void;
}

export function TaskEditorModal({ open, task, initialDate, onClose }: TaskEditorModalProps) {
  const largeText = useLargeText();
  const createTask = useMobileAppStore((s) => s.createTask);
  const updateTask = useMobileAppStore((s) => s.updateTask);
  const deleteTask = useMobileAppStore((s) => s.deleteTask);
  const failQuest = useMobileAppStore((s) => s.failQuest);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({
    categoryId: '',
    subCategoryId: '',
  });
  const [estimatedMinutes, setEstimatedMinutes] = useState('25');
  const [timerMode, setTimerMode] = useState<TimerMode>('estimate');
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const today = toDateKey(new Date());
    const categories = useMobileAppStore.getState().categories;
    const initialCategoryId =
      task === undefined
        ? activeCategories(categories)[0]?.id ?? ''
        : task.categoryId ?? findCategoryByName(categories, task.category)?.id ?? '';
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setSelection({
      categoryId: initialCategoryId,
      subCategoryId: task?.subCategoryId ?? '',
    });
    const editingStopwatch = task?.timerMode === 'stopwatch';
    setEstimatedMinutes(editingStopwatch ? '25' : String(task?.estimatedMinutes ?? 25));
    setTimerMode(editingStopwatch ? 'stopwatch' : 'estimate');
    const existingDate =
      task?.scheduledDate ?? (task !== undefined ? taskScheduledDateKey(task) : undefined);
    setScheduledDate(
      task === undefined ? (existingDate ?? initialDate ?? today) : (existingDate ?? ''),
    );
    setStartTime(task?.startTime ?? '');
    setEndTime(task?.endTime ?? '');
    setError(null);
  }, [open, task, initialDate]);

  const stopwatch = timerMode === 'stopwatch';

  const deriveEndTime = (start: string, minutesText: string): string | undefined => {
    const minutes = Number(minutesText);
    if (!Number.isFinite(minutes) || minutes < 1) return undefined;
    return addMinutesToTime(start, minutes);
  };

  const handleTimerModeChange = (mode: TimerMode) => {
    setTimerMode(mode);
    if (mode === 'stopwatch') return;
    const derived = deriveEndTime(startTime, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleStartTimeChange = (next: string) => {
    setStartTime(next);
    if (stopwatch) return;
    const derived = deriveEndTime(next, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleEstimatedMinutesChange = (next: string) => {
    setEstimatedMinutes(next);
    if (stopwatch) return;
    const derived = deriveEndTime(startTime, next);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleSave = () => {
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      setError('クエスト名を入力してください。');
      return;
    }

    let minutes = 0;

    if (!stopwatch) {
      minutes = Number(estimatedMinutes);
      if (!Number.isFinite(minutes) || minutes < 1 || minutes > 480) {
        setError('予定時間は1〜480分の範囲で入力してください。');
        return;
      }
    }

    const dateKey = scheduledDate.trim();
    if (dateKey !== '' && !isValidDateKey(dateKey)) {
      setError('日付は YYYY-MM-DD 形式で入力してください。');
      return;
    }
    const start = startTime.trim();
    let end = stopwatch ? '' : endTime.trim();
    if (start !== '' && !isValidTime(start)) {
      setError('開始時刻は HH:mm 形式で入力してください。');
      return;
    }
    if (!stopwatch && end !== '' && !isValidTime(end)) {
      setError('終了時刻は HH:mm 形式で入力してください。');
      return;
    }
    if (!stopwatch && start !== '' && end === '') {
      const derived = addMinutesToTime(start, minutes);
      if (derived === undefined) {
        setError(
          '予定時間が長すぎて終了時刻が翌日になります。開始時刻か予定時間を調整してください。',
        );
        return;
      }
      end = derived;
    }
    if (!stopwatch && (start === '') !== (end === '')) {
      setError('開始時刻と終了時刻は両方入力してください。');
      return;
    }
    if (
      !stopwatch &&
      !isValidTimeRange(start === '' ? undefined : start, end === '' ? undefined : end)
    ) {
      setError('終了時刻は開始時刻より後にしてください。');
      return;
    }
    if (start !== '' && dateKey === '') {
      setError('時刻を設定する場合は日付も入力してください。');
      return;
    }
    const schedule = {
      scheduledDate: dateKey === '' ? undefined : dateKey,
      startTime: start === '' ? undefined : start,
      endTime: stopwatch || end === '' ? undefined : end,
      scheduledAt: dateKey !== '' && start !== '' ? combineDateAndTime(dateKey, start) : undefined,
    };

    const common = {
      title: trimmedTitle,
      description: description.trim(),
      category: '',
      categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
      subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      estimatedMinutes: stopwatch ? 0 : Math.floor(minutes),
      timerMode: stopwatch ? ('stopwatch' as const) : undefined,
      ...schedule,
    };

    if (task !== undefined) {
      if (!updateTask(task.id, common)) {
        setError('日付または時刻が正しくないため保存できませんでした。');
        return;
      }
    } else {
      createTask(common);
    }
    onClose();
  };

  const handleDelete = () => {
    if (task === undefined) return;
    const message =
      task.status === 'interrupted'
        ? `「${task.title}」を削除しますか？中断中の進捗も破棄されます。`
        : `「${task.title}」を削除しますか？`;
    Alert.alert('予定を削除', message, [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '削除',
        style: 'destructive',
        onPress: () => {
          if (!deleteTask(task.id)) {
            setError(
              'この予定は削除できませんでした。進行中の場合はタイマーを終了してから操作してください。',
            );
            return;
          }
          onClose();
        },
      },
    ]);
  };

  const handleFail = () => {
    if (task === undefined) return;
    Alert.alert(
      'クエストを失敗にする',
      `「${task.title}」を失敗にします。再開できなくなります。確定済みの報酬と作業履歴は保持されます。`,
      [
        { text: '戻る', style: 'cancel' },
        {
          text: '失敗にする',
          style: 'destructive',
          onPress: () => {
            failQuest(task.id);
            onClose();
          },
        },
      ],
    );
  };

  const today = toDateKey(new Date());
  const dateChoices = [
    { value: today, label: '今日' },
    { value: addDaysToKey(today, 1), label: '明日' },
    { value: addDaysToKey(today, 2), label: '2日後' },
    { value: addDaysToKey(today, 7), label: '1週間後' },
  ];

  return (
    <ModalSheet
      visible={open}
      title={task === undefined ? '新しいクエスト' : 'クエストを編集'}
      subtitle="現実で取り組む内容と計測方式を登録します"
      onClose={onClose}
    >
      <FormField label="クエスト名（必須）">
        <GameTextInput
          value={title}
          onChangeText={setTitle}
          placeholder="例：数学の問題集 p.40-50"
          maxLength={100}
        />
      </FormField>

      <FormField label="内容・メモ">
        <GameTextInput
          value={description}
          onChangeText={setDescription}
          placeholder="例：関数の応用問題を解く"
          maxLength={500}
          multiline
        />
      </FormField>

      <CategoryPicker value={selection} onChange={setSelection} />

      <FormField label="計測方式">
        <SegmentedControl
          options={TIMER_MODE_OPTIONS}
          value={timerMode}
          onChange={(value) => handleTimerModeChange(value === 'stopwatch' ? 'stopwatch' : 'estimate')}
        />
      </FormField>

      {stopwatch ? (
        <Text style={styles.note}>
          予定時間なしで計測します。予定日・時刻は任意で設定できます。
        </Text>
      ) : (
        <FormField label="予定時間（分）">
          <GameTextInput
            value={estimatedMinutes}
            onChangeText={handleEstimatedMinutesChange}
            keyboardType="number-pad"
            placeholder="25"
            maxLength={3}
          />
        </FormField>
      )}

      <FormField label="予定日" hint="YYYY-MM-DD。未入力なら日付なしで登録します。">
        <GameTextInput
          value={scheduledDate}
          onChangeText={setScheduledDate}
          placeholder="2026-11-01"
          autoCapitalize="none"
        />
        <View style={styles.dateButtons}>
          {dateChoices.map((choice) => (
            <GameButton
              key={choice.value}
              label={choice.label}
              size="sm"
              variant={scheduledDate === choice.value ? 'primary' : 'ghost'}
              onPress={() => setScheduledDate(choice.value)}
            />
          ))}
        </View>
      </FormField>

      <View style={[styles.timeRow, largeText ? styles.timeRowStacked : null]}>
        <View style={styles.timeField}>
          <FormField label="開始時刻">
            <GameTextInput
              value={startTime}
              onChangeText={handleStartTimeChange}
              placeholder="19:00"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </FormField>
        </View>
        {!stopwatch && (
          <View style={styles.timeField}>
            <FormField label="終了時刻">
              <GameTextInput
                value={endTime}
                onChangeText={setEndTime}
                placeholder="19:25"
                keyboardType="numbers-and-punctuation"
                maxLength={5}
              />
            </FormField>
          </View>
        )}
      </View>

      {!stopwatch && (
        <Text style={styles.note}>
          開始時刻と予定時間から終了時刻を自動計算します。終了時刻は手動で変更できます。
        </Text>
      )}
      {stopwatch && (
        <Text style={styles.note}>
          開始時刻のみ指定できます。終了時刻は作業終了時に実作業時間として記録します。
        </Text>
      )}

      {error !== null && <Text style={styles.error}>{error}</Text>}

      <GameButton
        label={task === undefined ? 'クエストを追加' : '変更を保存'}
        onPress={handleSave}
        size="lg"
      />
      {(task?.status === 'planned' || task?.status === 'interrupted') && (
        <GameButton
          label="この予定を失敗にする"
          onPress={handleFail}
          variant="danger"
        />
      )}
      {task !== undefined && (
        <GameButton label="この予定を削除" onPress={handleDelete} variant="danger" />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  dateButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  timeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  timeRowStacked: {
    flexDirection: 'column',
  },
  timeField: {
    flex: 1,
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 20,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  error: {
    color: colors.dangerInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    lineHeight: 20,
  },
});
