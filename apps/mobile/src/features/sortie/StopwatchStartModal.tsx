import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import { DESTINATIONS, activeCategories } from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useDiscardGuard } from '../../hooks/useDiscardGuard';
import { useLargeText } from '../../hooks/useLargeText';
import { partyEfficiencyMap, partyTotalEfficiency } from '../../lib/party';
import { FormField, GameButton, GameTextInput, ModalSheet } from '../../ui';
import { colors, typography, radius, spacing } from '../../theme/tokens';
import { CategoryPicker, type CategorySelection } from '../taxonomy/CategoryPicker';
import { DestinationPicker } from './DestinationPicker';
import { PartyPicker } from './PartyPicker';

interface StopwatchStartModalProps {
  open: boolean;
  onClose: () => void;
}

/** 内容を設定したストップウォッチタスクを、その場で開始するモーダル */
export function StopwatchStartModal({ open, onClose }: StopwatchStartModalProps) {
  const largeText = useLargeText();
  const characters = useMobileAppStore((s) => s.characters);
  const startStopwatchTask = useMobileAppStore((s) => s.startStopwatchTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selection, setSelection] = useState<CategorySelection>({
    categoryId: '',
    subCategoryId: '',
  });
  const [destinationId, setDestinationId] = useState(DESTINATIONS[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const baselineRef = useRef<string | null>(null);
  const titleRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    const initialTitle = '';
    const initialDescription = '';
    const initialSelection: CategorySelection = {
      categoryId: activeCategories(useMobileAppStore.getState().categories)[0]?.id ?? '',
      subCategoryId: '',
    };
    const initialDestinationId = DESTINATIONS[0].id;
    const initialSelectedIds =
      characters[0] !== undefined ? [characters[0].definitionId] : [];
    setTitle(initialTitle);
    setDescription(initialDescription);
    setSelection(initialSelection);
    setDestinationId(initialDestinationId);
    setSelectedIds(initialSelectedIds);
    setError(null);
    setTitleError(null);
    baselineRef.current = JSON.stringify({
      title: initialTitle,
      description: initialDescription,
      categoryId: initialSelection.categoryId,
      subCategoryId: initialSelection.subCategoryId,
      destinationId: initialDestinationId,
      selectedIds: initialSelectedIds,
    });
  }, [open, characters]);

  const isDirty =
    baselineRef.current !== null &&
    baselineRef.current !==
      JSON.stringify({
        title,
        description,
        categoryId: selection.categoryId,
        subCategoryId: selection.subCategoryId,
        destinationId,
        selectedIds,
      });
  const requestClose = useDiscardGuard(isDirty, onClose);

  const destination = DESTINATIONS.find((item) => item.id === destinationId) ?? DESTINATIONS[0];
  const efficiencyById = useMemo(
    () => partyEfficiencyMap(characters, destination),
    [characters, destination],
  );
  const totalEfficiency = partyTotalEfficiency(efficiencyById, selectedIds);

  const toggleCharacter = (definitionId: string) => {
    const next = selectedIds.includes(definitionId)
      ? selectedIds.filter((id) => id !== definitionId)
      : [...selectedIds, definitionId];
    setSelectedIds(next);
    if (next.length > 0) setError(null);
  };

  const handleStart = () => {
    const trimmedTitle = title.trim();
    if (trimmedTitle === '') {
      setTitleError('タスク名を入力してください。');
      titleRef.current?.focus();
      return;
    }
    setTitleError(null);
    if (selectedIds.length === 0) {
      setError('派遣する仲間を1人以上選んでください。');
      return;
    }
    const sessionId = startStopwatchTask(
      {
        title: trimmedTitle,
        description: description.trim(),
        category: '',
        categoryId: selection.categoryId === '' ? undefined : selection.categoryId,
        subCategoryId: selection.subCategoryId === '' ? undefined : selection.subCategoryId,
      },
      destinationId,
      selectedIds,
    );
    if (sessionId === null) {
      setError('計測を開始できませんでした。進行中の作業がないか確認してください。');
      return;
    }
    onClose();
  };

  return (
    <ModalSheet
      visible={open}
      title="ストップウォッチで開始"
      subtitle="予定時間を決めず、今から経過時間を計測します"
      onClose={requestClose}
    >
      <FormField label="タスク名（必須）" error={titleError ?? undefined}>
        <GameTextInput
          inputRef={titleRef}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            if (titleError !== null && value.trim() !== '') setTitleError(null);
          }}
          placeholder="例：数学の問題集 p.40-50"
          maxLength={100}
          invalid={titleError !== null}
          accessibilityHint={titleError ?? undefined}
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

      <View style={[styles.summary, largeText ? styles.summaryStacked : null]}>
        <View style={[styles.summaryItem, largeText ? styles.summaryItemStacked : null]}>
          <Text style={styles.summaryLabel}>計測方式</Text>
          <Text style={styles.summaryValue}>ストップウォッチ</Text>
        </View>
        <View style={[styles.summaryItem, largeText ? styles.summaryItemStacked : null]}>
          <Text style={styles.summaryLabel}>編成人数</Text>
          <Text style={styles.summaryValue}>{selectedIds.length}人</Text>
        </View>
        <View style={[styles.summaryItem, largeText ? styles.summaryItemStacked : null]}>
          <Text style={styles.summaryLabel}>収集効率</Text>
          <Text style={styles.summaryValue}>{totalEfficiency.toFixed(1)}</Text>
        </View>
      </View>

      <DestinationPicker value={destinationId} onChange={setDestinationId} />
      <PartyPicker
        characters={characters}
        destination={destination}
        selectedIds={selectedIds}
        onToggle={toggleCharacter}
      />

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
        label={
          selectedIds.length === 0 ? '仲間を選んでください' : 'ストップウォッチで開始'
        }
        onPress={handleStart}
        size="lg"
      />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryStacked: {
    flexDirection: 'column',
  },
  summaryItem: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  summaryItemStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  summaryValue: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
    marginTop: 2,
  },
  error: {
    color: colors.dangerInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    lineHeight: 20,
  },
});
