import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useLargeText } from '../hooks/useLargeText';
import { colors, typography, radius, shadows, spacing } from '../theme/tokens';

export interface SegmentOption {
  value: string;
  label: string;
  meta?: string;
}

interface SegmentedControlProps {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  style?: StyleProp<ViewStyle>;
}

export function SegmentedControl({ options, value, onChange, style }: SegmentedControlProps) {
  const largeText = useLargeText();
  return (
    <View style={[styles.track, largeText ? styles.trackStacked : null, style]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              largeText ? styles.segmentStacked : null,
              selected ? styles.segmentSelected : null,
              pressed ? styles.pressed : null,
            ]}
          >
            {selected && <View style={styles.selectedMark} />}
            <Text style={[styles.label, selected ? styles.labelSelected : null]}>
              {option.label}
            </Text>
            {option.meta !== undefined && (
              <Text style={[styles.meta, selected ? styles.metaSelected : null]}>
                {option.meta}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  trackStacked: {
    flexDirection: 'column',
    borderRadius: radius.lg,
  },
  segment: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  segmentStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    flexDirection: 'column',
    borderRadius: radius.md,
  },
  segmentSelected: {
    backgroundColor: colors.surface,
    ...shadows.soft,
  },
  selectedMark: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  pressed: {
    opacity: 0.78,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '800',
    includeFontPadding: false,
  },
  labelSelected: {
    color: colors.primaryDark,
  },
  meta: {
    flexShrink: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    color: colors.textSubtle,
    fontSize: typography.caption.fontSize,
    lineHeight: typography.caption.lineHeight,
    fontWeight: '800',
    includeFontPadding: false,
  },
  metaSelected: {
    color: colors.primaryDark,
  },
});
