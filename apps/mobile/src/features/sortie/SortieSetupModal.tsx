import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Task } from '@tasmate/types';
import { DESTINATIONS } from '@tasmate/core';
import { useMobileAppStore } from '../../stores/appStore';
import { useDiscardGuard } from '../../hooks/useDiscardGuard';
import { useLargeText } from '../../hooks/useLargeText';
import { partyEfficiencyMap, partyTotalEfficiency } from '../../lib/party';
import { GameButton, ModalSheet } from '../../ui';
import { colors, typography, radius, spacing } from '../../theme/tokens';
import { DestinationPicker } from './DestinationPicker';
import { PartyPicker } from './PartyPicker';

interface SortieSetupModalProps {
  open: boolean;
  task: Task | null;
  onClose: () => void;
}

export function SortieSetupModal({ open, task, onClose }: SortieSetupModalProps) {
  const largeText = useLargeText();
  const characters = useMobileAppStore((s) => s.characters);
  const startSession = useMobileAppStore((s) => s.startSession);
  const [destinationId, setDestinationId] = useState(DESTINATIONS[0].id);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const baselineRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) {
      baselineRef.current = null;
      return;
    }
    const initialDestinationId = DESTINATIONS[0].id;
    const initialSelectedIds =
      characters[0] !== undefined ? [characters[0].definitionId] : [];
    setDestinationId(initialDestinationId);
    setSelectedIds(initialSelectedIds);
    setError(null);
    baselineRef.current = JSON.stringify({
      destinationId: initialDestinationId,
      selectedIds: initialSelectedIds,
    });
  }, [open, task?.id, characters]);

  const isDirty =
    baselineRef.current !== null &&
    baselineRef.current !== JSON.stringify({ destinationId, selectedIds });
  const requestClose = useDiscardGuard(isDirty, onClose);

  const destination = DESTINATIONS.find((item) => item.id === destinationId) ?? DESTINATIONS[0];
  const efficiencyById = useMemo(
    () => partyEfficiencyMap(characters, destination),
    [characters, destination],
  );
  const totalEfficiency = partyTotalEfficiency(efficiencyById, selectedIds);

  if (task === null) return null;

  const stopwatch = task.timerMode === 'stopwatch';

  const toggleCharacter = (definitionId: string) => {
    const next = selectedIds.includes(definitionId)
      ? selectedIds.filter((id) => id !== definitionId)
      : [...selectedIds, definitionId];
    setSelectedIds(next);
    if (next.length > 0) setError(null);
  };

  const handleStart = () => {
    if (selectedIds.length === 0) {
      setError('派遣する仲間を1人以上選んでください。');
      return;
    }
    startSession(task.id, destinationId, selectedIds);
    onClose();
  };

  return (
    <ModalSheet visible={open} title="出撃準備" subtitle={task.title} onClose={requestClose}>
      <View style={[styles.summary, largeText ? styles.summaryStacked : null]}>
        <View style={[styles.summaryItem, largeText ? styles.summaryItemStacked : null]}>
          <Text style={styles.summaryLabel}>計測方式</Text>
          <Text style={styles.summaryValue}>
            {stopwatch ? 'ストップウォッチ' : `${task.estimatedMinutes}分`}
          </Text>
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

      {stopwatch && (
        <Text style={styles.hint}>予定時間なしで経過時間を計測します。</Text>
      )}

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
          selectedIds.length === 0
            ? '仲間を選んでください'
            : stopwatch
              ? '計測を開始'
              : '出撃して作業開始'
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
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 17,
  },
  error: {
    color: colors.dangerInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    lineHeight: 20,
  },
});
