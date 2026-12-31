import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import type { RecurrenceRule, TimerMode } from '@tasmate/types';
import {
  WEEKDAY_LABELS,
  activeCategories,
  addMinutesToTime,
  findCategoryByName,
  isValidDateKey,
  isValidTime,
  isValidTimeRange,
  toDateKey,
} from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useDiscardGuard } from '../../hooks/useDiscardGuard';
import { useLargeText } from '../../hooks/useLargeText';
import {
  ChipGroup,
  FormField,
  GameButton,
  GameTextInput,
  ModalSheet,
  SegmentedControl,
} from '../../ui';
import { CategoryPicker, type CategorySelection } from '../taxonomy/CategoryPicker';
import { colors, typography, radius, spacing } from '../../theme/tokens';

interface RecurrenceEditorModalProps {
  open: boolean;
  rule?: RecurrenceRule;
  onClose: () => void;
}

const DAY_OPTIONS = WEEKDAY_LABELS.map((label, index) => ({
  value: String(index + 1),
  label,
}));

const ALL_DAY_VALUES = DAY_OPTIONS.map((option) => option.value);

const TIMER_MODE_OPTIONS = [
  { value: 'estimate', label: '予定時間' },
  { value: 'stopwatch', label: 'ストップウォッチ' },
];

type FieldKey =
  | 'title'
  | 'estimatedMinutes'
  | 'days'
  | 'effectiveFrom'
  | 'effectiveUntil'
  | 'startTime'
  | 'endTime';
type FieldErrors = Partial<Record<FieldKey, string>>;

export function RecurrenceEditorModal({ open, rule, onClose }: RecurrenceEditorModalProps) {
  const largeText = useLargeText();
  const createRecurrenceRule = useMobileAppStore((s) => s.createRecurrenceRule);
  const updateRecurrenceRule = useMobileAppStore((s) => s.updateRecurrenceRule);
  const deleteRecurrenceRule = useMobileAppStore((s) => s.deleteRecurrenceRule);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({
    categoryId: '',
    subCategoryId: '',
  });
  const [estimatedMinutes, setEstimatedMinutes] = useState('25');
  const [timerMode, setTimerMode] = useState<TimerMode>('estimate');
  const [days, setDays] = useState<string[]>([]);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [effectiveUntil, setEffectiveUntil] = useState('');
  const [isRoutine, setIsRoutine] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const baselineRef = useRef<string | null>(null);
  const titleRef = useRef<TextInputInstance>(null);
  const estimatedMinutesRef = useRef<TextInputInstance>(null);
  const effectiveFromRef = useRef<TextInputInstance>(null);
  const effectiveUntilRef = useRef<TextInputInstance>(null);
  const startTimeRef = useRef<TextInputInstance>(null);
  const endTimeRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    const categories = useMobileAppStore.getState().categories;
    const initialCategoryId =
      rule === undefined
        ? activeCategories(categories)[0]?.id ?? ''
        : rule.categoryId ?? findCategoryByName(categories, rule.category)?.id ?? '';
    const initialTitle = rule?.title ?? '';
    const initialDescription = rule?.description ?? '';
    const initialSubCategoryId = rule?.subCategoryId ?? '';
    const initialEstimatedMinutes =
      rule?.timerMode === 'stopwatch' ? '25' : String(rule?.estimatedMinutes ?? 25);
    const initialTimerMode: TimerMode =
      rule?.timerMode === 'stopwatch' ? 'stopwatch' : 'estimate';
    const initialDays = (rule?.daysOfWeek ?? [1]).map(String);
    const initialStartTime = rule?.startTime ?? '';
    const initialEndTime = rule?.endTime ?? '';
    const initialEffectiveFrom = rule?.effectiveFrom ?? toDateKey(new Date());
    const initialEffectiveUntil = rule?.effectiveUntil ?? '';
    const initialIsRoutine = rule?.isRoutine === true;
    setTitle(initialTitle);
    setDescription(initialDescription);
    setSelection({
      categoryId: initialCategoryId,
      subCategoryId: initialSubCategoryId,
    });
    setEstimatedMinutes(initialEstimatedMinutes);
    setTimerMode(initialTimerMode);
    setDays(initialDays);
    setStartTime(initialStartTime);
    setEndTime(initialEndTime);
    setEffectiveFrom(initialEffectiveFrom);
    setEffectiveUntil(initialEffectiveUntil);
    setIsRoutine(initialIsRoutine);
    setError(null);
    setFieldErrors({});
    baselineRef.current = JSON.stringify({
      title: initialTitle,
      description: initialDescription,
      categoryId: initialCategoryId,
      subCategoryId: initialSubCategoryId,
      estimatedMinutes: initialEstimatedMinutes,
      timerMode: initialTimerMode,
      days: initialDays,
      startTime: initialStartTime,
      endTime: initialEndTime,
      effectiveFrom: initialEffectiveFrom,
      effectiveUntil: initialEffectiveUntil,
      isRoutine: initialIsRoutine,
    });
  }, [open, rule]);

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
        days,
        startTime,
        endTime,
        effectiveFrom,
        effectiveUntil,
        isRoutine,
      });
  const requestClose = useDiscardGuard(isDirty, onClose);

  const clearFieldError = (key: FieldKey) => {
    setFieldErrors((current) => {
      if (current[key] === undefined) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const failValidation = (key: FieldKey, message: string) => {
    setFieldErrors({ [key]: message });
    setError(null);
    switch (key) {
      case 'title':
        titleRef.current?.focus();
        break;
      case 'estimatedMinutes':
        estimatedMinutesRef.current?.focus();
        break;
      case 'effectiveFrom':
        effectiveFromRef.current?.focus();
        break;
      case 'effectiveUntil':
        effectiveUntilRef.current?.focus();
        break;
      case 'startTime':
        startTimeRef.current?.focus();
        break;
      case 'endTime':
        endTimeRef.current?.focus();
        break;
    }
  };

  const toggleDay = (value: string) => {
    setDays((current) =>
      current.includes(value)
        ? current.filter((day) => day !== value)
        : [...current, value].sort((a, b) => Number(a) - Number(b)),
    );
    clearFieldError('days');
  };

  const allDaysSelected = days.length === ALL_DAY_VALUES.length;

  const toggleAllDays = () => {
    setDays((current) =>
      current.length === ALL_DAY_VALUES.length ? [] : [...ALL_DAY_VALUES],
    );
    clearFieldError('days');
  };

  const deriveEndTime = (start: string, minutesText: string): string | undefined => {
    const value = Number(minutesText);
    if (!Number.isFinite(value) || value < 1) return undefined;
    return addMinutesToTime(start, value);
  };

  const handleTimerModeChange = (mode: TimerMode) => {
    setTimerMode(mode);
    if (mode === 'stopwatch') {
      clearFieldError('estimatedMinutes');
      return;
    }
    const minutes = estimatedMinutes.trim() === '' ? '25' : estimatedMinutes;
    setEstimatedMinutes(minutes);
    const derived = deriveEndTime(startTime, minutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleStartTimeChange = (next: string) => {
    setStartTime(next);
    clearFieldError('startTime');
    if (timerMode === 'stopwatch') return;
    const derived = deriveEndTime(next, estimatedMinutes);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleEstimatedMinutesChange = (next: string) => {
    setEstimatedMinutes(next);
    clearFieldError('estimatedMinutes');
    if (timerMode === 'stopwatch') return;
    const derived = deriveEndTime(startTime, next);
    if (derived !== undefined) setEndTime(derived);
  };

  const handleSave = () => {
    if (title.trim() === '') {
      failValidation('title', '予定名を入力してください。');
      return;
    }
    const stopwatch = timerMode === 'stopwatch';
    const minutes = Number(estimatedMinutes);
    if (!stopwatch && (!Number.isFinite(minutes) || minutes < 1 || minutes > 480)) {
      failValidation('estimatedMinutes', '予定時間は1〜480分の範囲で入力してください。');
      return;
    }
    if (days.length === 0) {
      failValidation('days', '繰り返す曜日を1つ以上選んでください。');
      return;
    }
    if (!isValidDateKey(effectiveFrom)) {
      failValidation('effectiveFrom', '開始日は YYYY-MM-DD 形式で入力してください。');
      return;
    }
    const until = effectiveUntil.trim();
    if (until !== '' && !isValidDateKey(until)) {
      failValidation('effectiveUntil', '終了日は YYYY-MM-DD 形式で入力してください。');
      return;
    }
    if (until !== '' && until < effectiveFrom) {
      failValidation('effectiveUntil', '終了日は開始日以降にしてください。');
      return;
    }
    const start = startTime.trim();
    let end = stopwatch ? '' : endTime.trim();
    if (start !== '' && !isValidTime(start)) {
      failValidation('startTime', '開始時刻は HH:mm 形式で入力してください。');
      return;
    }
    if (!stopwatch && end !== '' && !isValidTime(end)) {
      failValidation('endTime', '終了時刻は HH:mm 形式で入力してください。');
      return;
    }
    if (!stopwatch && start !== '' && end === '') {
      const derived = addMinutesToTime(start, Math.floor(minutes));
      if (derived === undefined) {
        failValidation(
          'estimatedMinutes',
          '予定時間が長すぎて終了時刻が翌日になります。開始時刻か予定時間を調整してください。',
        );
        return;
      }
      end = derived;
    }
    if (!stopwatch && (start === '') !== (end === '')) {
      failValidation(
        start === '' ? 'startTime' : 'endTime',
        '開始時刻と終了時刻は両方入力してください。',
      );
      return;
    }
    if (
      !stopwatch &&
      !isValidTimeRange(start === '' ? undefined : start, end === '' ? undefined : end)
    ) {
      failValidation('endTime', '終了時刻は開始時刻より後にしてください。');
      return;
    }
    setFieldErrors({});
    setError(null);

    const input = {
      title: title.trim(),
      description: description.trim(),
      category: '',
      categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
      subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      estimatedMinutes: stopwatch ? 0 : Math.floor(minutes),
      timerMode: stopwatch ? ('stopwatch' as const) : undefined,
      daysOfWeek: days.map(Number),
      startTime: start === '' ? undefined : start,
      endTime: stopwatch || end === '' ? undefined : end,
      effectiveFrom,
      effectiveUntil: until === '' ? undefined : until,
      isRoutine,
    };

    if (rule !== undefined) {
      updateRecurrenceRule(rule.id, input);
    } else {
      const id = createRecurrenceRule(input);
      if (id === '') {
        setError('繰り返し予定を作成できませんでした。入力内容を確認してください。');
        return;
      }
    }
    onClose();
  };

  const handleDelete = () => {
    if (rule === undefined) return;
    Alert.alert(
      '繰り返し予定を削除',
      'このルールと、これから先の未完了の予定を削除しますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: () => {
            deleteRecurrenceRule(rule.id);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <ModalSheet
      visible={open}
      title={rule === undefined ? '繰り返し予定を追加' : '繰り返し予定を編集'}
      subtitle="毎週決まった曜日に自動で予定を作成します"
      onClose={requestClose}
    >
      <FormField label="予定名（必須）" error={fieldErrors.title}>
        <GameTextInput
          inputRef={titleRef}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            clearFieldError('title');
          }}
          placeholder="例：英単語の復習"
          maxLength={100}
          invalid={fieldErrors.title !== undefined}
          accessibilityHint={fieldErrors.title}
        />
      </FormField>

      <FormField label="内容・メモ">
        <GameTextInput
          value={description}
          onChangeText={setDescription}
          placeholder="例：単語帳 p.20まで"
          maxLength={500}
          multiline
        />
      </FormField>

      <CategoryPicker value={selection} onChange={setSelection} />

      <FormField label="計測方式">
        <SegmentedControl
          options={TIMER_MODE_OPTIONS}
          value={timerMode}
          onChange={(value) =>
            handleTimerModeChange(value === 'stopwatch' ? 'stopwatch' : 'estimate')
          }
        />
      </FormField>

      {timerMode === 'estimate' ? (
        <FormField label="予定時間（分）" error={fieldErrors.estimatedMinutes}>
          <GameTextInput
            inputRef={estimatedMinutesRef}
            value={estimatedMinutes}
            onChangeText={handleEstimatedMinutesChange}
            keyboardType="number-pad"
            maxLength={3}
            invalid={fieldErrors.estimatedMinutes !== undefined}
            accessibilityHint={fieldErrors.estimatedMinutes}
          />
        </FormField>
      ) : (
        <Text style={styles.note}>
          予定時間なしで登録します。終了時の実作業時間を記録します。
        </Text>
      )}

      <FormField
        label="予定の種類"
        hint={
          isRoutine
            ? '予定日を過ぎて未着手の予定は自動で片付けられ、週次達成の分母には含まれません。完了時は通常より少ない報酬になります。'
            : undefined
        }
      >
        <SegmentedControl
          options={[
            { value: 'normal', label: '通常' },
            { value: 'routine', label: 'ルーティン' },
          ]}
          value={isRoutine ? 'routine' : 'normal'}
          onChange={(value) => setIsRoutine(value === 'routine')}
        />
      </FormField>

      <FormField label="繰り返す曜日" error={fieldErrors.days}>
        <View style={styles.dayPicker}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              allDaysSelected ? 'すべての曜日の選択を解除' : 'すべての曜日を選択'
            }
            accessibilityState={{ selected: allDaysSelected }}
            onPress={toggleAllDays}
            style={({ pressed }) => [
              styles.allDaysChip,
              allDaysSelected ? styles.allDaysChipSelected : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <Text
              style={[styles.allDaysLabel, allDaysSelected ? styles.allDaysLabelSelected : null]}
            >
              すべて
            </Text>
          </Pressable>
          <ChipGroup options={DAY_OPTIONS} selected={days} onToggle={toggleDay} multi />
        </View>
      </FormField>

      <View style={[styles.timeRow, largeText ? styles.timeRowStacked : null]}>
        <View style={styles.timeField}>
          <FormField label="開始時刻" error={fieldErrors.startTime}>
            <GameTextInput
              inputRef={startTimeRef}
              value={startTime}
              onChangeText={handleStartTimeChange}
              placeholder="19:00"
              maxLength={5}
              invalid={fieldErrors.startTime !== undefined}
              accessibilityHint={fieldErrors.startTime}
            />
          </FormField>
        </View>
        {timerMode === 'estimate' && (
          <View style={styles.timeField}>
            <FormField label="終了時刻" error={fieldErrors.endTime}>
              <GameTextInput
                inputRef={endTimeRef}
                value={endTime}
                onChangeText={(value) => {
                  setEndTime(value);
                  clearFieldError('endTime');
                }}
                placeholder="19:25"
                maxLength={5}
                invalid={fieldErrors.endTime !== undefined}
                accessibilityHint={fieldErrors.endTime}
              />
            </FormField>
          </View>
        )}
      </View>

      {timerMode === 'estimate' && (
        <Text style={styles.note}>
          開始時刻と予定時間から終了時刻を自動計算します。終了時刻は手動で変更できます。
        </Text>
      )}
      {timerMode === 'stopwatch' && (
        <Text style={styles.note}>
          開始時刻のみ指定できます。終了時刻は作業終了時に実作業時間として記録します。
        </Text>
      )}

      <View style={[styles.timeRow, largeText ? styles.timeRowStacked : null]}>
        <View style={styles.timeField}>
          <FormField label="開始日" error={fieldErrors.effectiveFrom}>
            <GameTextInput
              inputRef={effectiveFromRef}
              value={effectiveFrom}
              onChangeText={(value) => {
                setEffectiveFrom(value);
                clearFieldError('effectiveFrom');
              }}
              placeholder="2026-11-01"
              autoCapitalize="none"
              invalid={fieldErrors.effectiveFrom !== undefined}
              accessibilityHint={fieldErrors.effectiveFrom}
            />
          </FormField>
        </View>
        <View style={styles.timeField}>
          <FormField label="終了日（任意）" error={fieldErrors.effectiveUntil}>
            <GameTextInput
              inputRef={effectiveUntilRef}
              value={effectiveUntil}
              onChangeText={(value) => {
                setEffectiveUntil(value);
                clearFieldError('effectiveUntil');
              }}
              placeholder="未設定"
              autoCapitalize="none"
              invalid={fieldErrors.effectiveUntil !== undefined}
              accessibilityHint={fieldErrors.effectiveUntil}
            />
          </FormField>
        </View>
      </View>

      {error !== null && (
        <Text
          style={styles.error}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          {error}
        </Text>
      )}

      <GameButton
        label={rule === undefined ? '繰り返し予定を追加' : '変更を保存'}
        onPress={handleSave}
        size="lg"
      />
      {rule !== undefined && (
        <GameButton label="この繰り返しを削除" onPress={handleDelete} variant="danger" />
      )}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  dayPicker: {
    gap: spacing.sm,
  },
  allDaysChip: {
    alignSelf: 'flex-start',
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  allDaysChipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderBottomWidth: 2,
  },
  allDaysLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  allDaysLabelSelected: {
    color: colors.primaryDark,
  },
  pressed: {
    opacity: 0.75,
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
