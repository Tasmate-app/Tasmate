import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLargeText } from '../hooks/useLargeText';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { colors, typography, radius, spacing } from '../theme/tokens';

export interface ChipOption {
  value: string;
  label: string;
  meta?: string;
  color?: string;
}

interface ChipGroupProps {
  options: ChipOption[];
  selected: string[];
  onToggle: (value: string) => void;
  multi?: boolean;
  accessibilityLabel?: string;
}

export function ChipGroup({
  options,
  selected,
  onToggle,
  multi = false,
  accessibilityLabel,
}: ChipGroupProps) {
  const reduceMotion = useReducedMotion();
  const largeText = useLargeText();
  return (
    <View style={styles.wrap} accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isSelected = selected.includes(option.value);
        return (
          <Pressable
            key={option.value}
            accessibilityRole={multi ? 'checkbox' : 'radio'}
            accessibilityLabel={option.label}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onToggle(option.value)}
            style={({ pressed }) => [
              styles.chip,
              largeText ? styles.chipStacked : null,
              isSelected ? styles.chipSelected : null,
              option.color !== undefined && isSelected
                ? { borderColor: option.color }
                : null,
              pressed ? [styles.chipPressed, reduceMotion ? null : styles.chipPressedScale] : null,
            ]}
          >
            {option.color !== undefined && (
              <View style={[styles.dot, { backgroundColor: option.color }]} />
            )}
            <Text style={[styles.label, isSelected ? styles.labelSelected : null]}>
              {option.label}
            </Text>
            {option.meta !== undefined && (
              <Text style={styles.meta}>{option.meta}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  chipStacked: {
    width: '100%',
    borderRadius: radius.lg,
  },
  chipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
    borderBottomWidth: 2,
  },
  chipPressed: {
    opacity: 0.75,
  },
  chipPressedScale: {
    transform: [{ scale: 0.98 }],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  label: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  labelSelected: {
    color: colors.primaryDark,
  },
  meta: {
    flexShrink: 1,
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
});
