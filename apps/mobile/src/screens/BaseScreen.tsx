import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  CHARACTER_DEFINITIONS,
  FACILITY_DEFINITIONS,
  experienceToNextLevel,
  facilityLevelFactor,
  formatFacilityProduction,
  planLevelUp,
} from '@tasmate/core';
import { RoomScene } from '../game3d/RoomScene';
import { useMobileAppStore } from '../stores/appStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useLargeText } from '../hooks/useLargeText';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import {
  Badge,
  CharacterEmblem,
  CharacterPortrait,
  GameButton,
  Panel,
  ProgressBar,
  ScreenBackground,
  ScreenHeader,
  StatTile,
  screenContent,
} from '../ui';
import {
  attributePalette,
  colors,
  typography,
  radius,
  shadows,
  spacing,
  withAlpha,
} from '../theme/tokens';

export function BaseScreen() {
  const reduceMotion = useReducedMotion();
  const largeText = useLargeText();
  const router = useRouter();
  const characters = useMobileAppStore((s) => s.characters);
  const facilities = useMobileAppStore((s) => s.facilities);
  const itemInventory = useMobileAppStore((s) => s.itemInventory);
  const levelUpCharacter = useMobileAppStore((s) => s.levelUpCharacter);

  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { height } = useWindowDimensions();
  const canvasHeight = Math.min(520, Math.max(340, Math.round(height * 0.52)));
  const activeFacilities = facilities.filter((facility) => facility.enabled).length;

  const selectedCharacter = characters.find(
    (character) => character.definitionId === selectedCharacterId,
  );
  const selectedCharacterDefinition = CHARACTER_DEFINITIONS.find(
    (definition) => definition.id === selectedCharacterId,
  );
  const selectedFacility = facilities.find(
    (facility) => facility.definitionId === selectedFacilityId,
  );
  const selectedFacilityDefinition = FACILITY_DEFINITIONS.find(
    (definition) => definition.id === selectedFacilityId,
  );
  const selectedLevelPlan =
    selectedCharacter !== undefined ? planLevelUp(selectedCharacter, itemInventory) : null;
  const selectedAtMaxLevel =
    selectedCharacter !== undefined &&
    selectedLevelPlan !== null &&
    selectedCharacter.level >= selectedLevelPlan.maxLevel;
  const levelUpCoinCost =
    selectedLevelPlan?.items.find((stack) => stack.itemId === 'coin')?.quantity ?? 0;
  const levelUpStardustCost =
    selectedLevelPlan?.items.find((stack) => stack.itemId === 'stardust')?.quantity ?? 0;

  const selectCharacter = (id: string) => {
    setSelectedCharacterId(id);
    setSelectedFacilityId(null);
    setFeedback(null);
  };
  const selectFacility = (id: string) => {
    setSelectedFacilityId(id);
    setSelectedCharacterId(null);
    setFeedback(null);
  };
  const clearSelection = () => {
    setSelectedCharacterId(null);
    setSelectedFacilityId(null);
    setFeedback(null);
  };

  return (
    <ScreenBackground>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="BASE / SHARE HOUSE"
          title="拠点"
          subtitle="3Dシェアハウスを拠点に、仲間と施設の様子を見てみよう。"
          right={
            <View style={styles.baseChip}>
              <View style={styles.baseChipIcon}>
                <Text
                  style={styles.baseChipGlyph}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  ⌂
                </Text>
              </View>
              <View style={styles.baseChipText}>
                <Text style={styles.baseChipValue}>
                  {activeFacilities}/{facilities.length}
                </Text>
                <Text style={styles.baseChipLabel}>施設稼働</Text>
              </View>
            </View>
          }
        />

        <View style={[styles.roomFrame, { height: canvasHeight }]}>
          <View style={styles.roomScene}>
            <RoomScene
              characters={characters.map((character) => {
                const definition = CHARACTER_DEFINITIONS.find(
                  (item) => item.id === character.definitionId,
                );
                return {
                  definitionId: character.definitionId,
                  color: attributePalette[definition?.attribute ?? 'none'].color,
                };
              })}
              selectedCharacterId={selectedCharacterId}
              selectedFacilityId={selectedFacilityId}
              onSelectCharacter={selectCharacter}
              onSelectFacility={selectFacility}
              onClearSelection={clearSelection}
            />
          </View>
          <View pointerEvents="none" style={styles.roomTop}>
            <View style={styles.roomTitleOverlay}>
              <Text style={styles.roomEyebrow}>SHARE HOUSE / HOME</Text>
              <Text style={styles.roomTitle}>みんなの拠点</Text>
            </View>
          </View>
          <View pointerEvents="none" style={styles.roomHint}>
            <Text style={styles.roomHintText}>
              ドラッグで視点回転・ピンチでズーム / 机：コイン工房 / 棚：星屑ハウス / 住人をタップ
            </Text>
          </View>
          <View pointerEvents="none" style={styles.roomShine} />
        </View>

        <View style={[styles.quickRow, largeText ? styles.quickRowStacked : null]}>
          <QuickStat
            glyph="✦"
            label="住人"
            value={`${characters.length}`}
            unit="人"
            color={colors.accent}
          />
          <QuickStat
            glyph="⌂"
            label="稼働施設"
            value={`${activeFacilities}`}
            unit={` / ${facilities.length}`}
            color={colors.secondary}
          />
          <GameButton
            label="キャラ画面 →"
            size="sm"
            variant="secondary"
            onPress={() => router.push('/character')}
            style={[styles.quickAction, largeText ? styles.quickActionStacked : null]}
          />
        </View>

        {selectedCharacter !== undefined && selectedCharacterDefinition !== undefined && (
          <Panel
            title={selectedCharacterDefinition.name}
            eyebrow="RESIDENT / STATUS"
            accentColor={attributePalette[selectedCharacterDefinition.attribute].color}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="選択を解除"
                onPress={clearSelection}
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
                ]}
              >
                <Text
                  style={styles.closeText}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  ×
                </Text>
              </Pressable>
            }
          >
            <View style={[styles.characterHero, largeText ? styles.characterHeroStacked : null]}>
              <View
                style={[
                  styles.portraitFrame,
                  {
                    backgroundColor: attributePalette[selectedCharacterDefinition.attribute].soft,
                    borderColor: withAlpha(
                      attributePalette[selectedCharacterDefinition.attribute].color,
                      0.3,
                    ),
                  },
                ]}
              >
                <CharacterPortrait
                  attribute={selectedCharacterDefinition.attribute}
                  size={104}
                  level={selectedCharacter.level}
                />
              </View>
              <View style={styles.characterHeroBody}>
                <Badge
                  label={`${attributePalette[selectedCharacterDefinition.attribute].label}属性`}
                  tone="primary"
                />
                <Text style={styles.characterDescription}>
                  {selectedCharacterDefinition.description}
                </Text>
                <View style={styles.characterLevelRow}>
                  <Text style={styles.characterLevel}>
                    Lv.{selectedCharacter.level} / {selectedLevelPlan?.maxLevel ?? '-'}
                  </Text>
                  <Text style={styles.characterLevelMeta}>
                    経験値 {selectedCharacter.experience} /{' '}
                    {experienceToNextLevel(selectedCharacter.level)}
                  </Text>
                </View>
                <ProgressBar
                  value={Math.min(
                    100,
                    (selectedCharacter.experience /
                      Math.max(1, experienceToNextLevel(selectedCharacter.level))) *
                      100,
                  )}
                  color={attributePalette[selectedCharacterDefinition.attribute].color}
                  height={9}
                />
              </View>
            </View>
            <View style={[styles.stats, largeText ? styles.statsStacked : null]}>
              <StatTile
                label="レベル"
                value={`Lv.${selectedCharacter.level}`}
                glyph="✦"
                tone={attributePalette[selectedCharacterDefinition.attribute].deep}
                style={largeText ? styles.statTileStacked : undefined}
              />
              <StatTile
                label="所持経験値"
                value={`${selectedCharacter.experience}`}
                glyph="◈"
                style={largeText ? styles.statTileStacked : undefined}
              />
              <StatTile
                label="次まで"
                value={`${Math.max(0, experienceToNextLevel(selectedCharacter.level) - selectedCharacter.experience)}`}
                glyph="↑"
                tone={colors.primaryDark}
                style={largeText ? styles.statTileStacked : undefined}
              />
            </View>
            <Text style={styles.note}>
              基礎効率 {selectedCharacterDefinition.baseEfficiency.toFixed(1)} / レベルアップ費用
              硬貨 {levelUpCoinCost}・星屑 {levelUpStardustCost}
            </Text>
            {!selectedAtMaxLevel && (
              <Text style={styles.note}>
                経験値が貯まると自動でレベルアップします。硬貨と星屑で早めに育てることもできます。
              </Text>
            )}
            <View style={[styles.actions, largeText ? styles.actionsStacked : null]}>
              <GameButton
                label="キャラクター画面で育成"
                variant="secondary"
                onPress={() => router.push('/character')}
                style={[styles.action, largeText ? styles.actionStacked : null]}
              />
              <GameButton
                label={
                  selectedAtMaxLevel
                    ? 'レベル上限に到達'
                    : selectedLevelPlan?.canLevelUp
                      ? `素材でレベルアップ（硬貨 ${levelUpCoinCost} / 星屑 ${levelUpStardustCost}）`
                      : '素材不足'
                }
                disabled={selectedLevelPlan?.canLevelUp !== true}
                onPress={() => {
                  const ok = levelUpCharacter(selectedCharacter.definitionId);
                  setFeedback(ok ? 'レベルアップしました。' : 'レベルアップできませんでした。');
                }}
                style={[styles.action, largeText ? styles.actionStacked : null]}
              />
            </View>
            {feedback !== null && <Text style={styles.feedback}>{feedback}</Text>}
          </Panel>
        )}

        {selectedFacility !== undefined && selectedFacilityDefinition !== undefined && (
          <Panel
            title={selectedFacilityDefinition.name}
            eyebrow="FACILITY / PRODUCTION"
            accentColor={colors.secondary}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="選択を解除"
                onPress={clearSelection}
                style={({ pressed }) => [
                  styles.closeButton,
                  pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
                ]}
              >
                <Text
                  style={styles.closeText}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  ×
                </Text>
              </Pressable>
            }
          >
            <View style={[styles.facilityHero, largeText ? styles.facilityHeroStacked : null]}>
              <View style={styles.facilityIconLarge}>
                <Text
                  style={styles.facilityIconLargeText}
                  maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                >
                  {selectedFacilityDefinition.type === 'currency' ? '◈' : '✦'}
                </Text>
              </View>
              <View style={styles.facilityHeroBody}>
                <View style={styles.facilityStatus}>
                  <Badge
                    label={selectedFacility.enabled ? '稼働中' : '停止中'}
                    tone={selectedFacility.enabled ? 'running' : 'neutral'}
                  />
                  <Badge label={`Lv.${selectedFacility.level}`} tone="primary" />
                </View>
                <Text style={styles.note}>{selectedFacilityDefinition.description}</Text>
              </View>
            </View>
            <View style={styles.facilityDetails}>
              <FacilityDetailRow
                label="現在の生産量"
                value={formatFacilityProduction(
                  selectedFacilityDefinition,
                  selectedFacility.level,
                )}
              />
              <FacilityDetailRow
                label="レベル補正"
                value={`×${facilityLevelFactor(selectedFacility.level).toFixed(1)}`}
              />
            </View>
            <Text style={styles.note}>
              強化と稼働の切り替えは施設タブで行えます。
            </Text>
            <GameButton
              label="施設タブで強化・稼働切替"
              variant="secondary"
              onPress={() => router.push('/facilities')}
            />
          </Panel>
        )}

        <Panel
          title="住人"
          eyebrow="RESIDENTS"
          subtitle="タップしてプロフィールと育成状況を確認"
          tone="accent"
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rail}
          >
            {characters.map((character) => {
              const definition = CHARACTER_DEFINITIONS.find(
                (item) => item.id === character.definitionId,
              );
              const attribute = definition?.attribute ?? 'none';
              const palette = attributePalette[attribute];
              const selected = character.definitionId === selectedCharacterId;
              return (
                <Pressable
                  key={character.definitionId}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => selectCharacter(character.definitionId)}
                  style={({ pressed }) => [
                    styles.unitCard,
                    largeText ? styles.unitCardLarge : null,
                    {
                      borderColor: selected
                        ? palette.color
                        : withAlpha(palette.color, 0.22),
                      backgroundColor: selected ? palette.soft : colors.surfaceMuted,
                    },
                    pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
                  ]}
                >
                  <CharacterEmblem
                    attribute={attribute}
                    size={58}
                    level={character.level}
                    selected={selected}
                  />
                  <Text style={styles.unitName}>
                    {definition?.name ?? character.definitionId}
                  </Text>
                  <Text style={styles.unitMeta}>
                    {palette.label} / 経験値 {character.experience}
                  </Text>
                  <ProgressBar
                    value={Math.min(
                      100,
                      (character.experience /
                        Math.max(1, experienceToNextLevel(character.level))) *
                        100,
                    )}
                    color={palette.color}
                    height={6}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        </Panel>

        <Panel
          title="施設"
          eyebrow="FACILITIES"
          subtitle="タップして生産状況を確認。強化は施設タブで行えます"
          tone="secondary"
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rail}
          >
            {facilities.map((facility) => {
              const definition = FACILITY_DEFINITIONS.find(
                (item) => item.id === facility.definitionId,
              );
              const selected = facility.definitionId === selectedFacilityId;
              return (
                <Pressable
                  key={facility.definitionId}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => selectFacility(facility.definitionId)}
                  style={({ pressed }) => [
                    styles.unitCard,
                    styles.facilityCard,
                    largeText ? styles.unitCardLarge : null,
                    selected ? styles.unitCardSelected : null,
                    pressed ? [styles.pressed, reduceMotion ? null : styles.pressedScale] : null,
                  ]}
                >
                  <View
                    style={[
                      styles.facilityIcon,
                      facility.enabled ? styles.facilityIconActive : null,
                    ]}
                  >
                    <Text
                      style={styles.facilityIconText}
                      maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                    >
                      {definition?.type === 'currency' ? '◈' : '✦'}
                    </Text>
                  </View>
                  <Text style={styles.unitName}>
                    {definition?.name ?? facility.definitionId}
                  </Text>
                  <Text style={styles.unitMeta}>Lv.{facility.level}</Text>
                  <Badge
                    label={facility.enabled ? '稼働中' : '停止中'}
                    tone={facility.enabled ? 'running' : 'neutral'}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.note}>施設は作業中のみ生産します。停止中の施設は生産しません。</Text>
        </Panel>
      </ScrollView>
    </ScreenBackground>
  );
}

function QuickStat({
  glyph,
  label,
  value,
  unit,
  color,
}: {
  glyph: string;
  label: string;
  value: string;
  unit: string;
  color: string;
}) {
  const largeText = useLargeText();
  return (
    <View style={[styles.quickTile, largeText ? styles.quickTileStacked : null]}>
      <View style={[styles.quickIcon, { backgroundColor: withAlpha(color, 0.13) }]}>
        <Text
          style={[styles.quickGlyph, { color }]}
          maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
        >
          {glyph}
        </Text>
      </View>
      <View style={styles.quickText}>
        <Text style={styles.quickLabel}>{label}</Text>
        <Text style={styles.quickValue}>
          {value}
          <Text style={styles.quickUnit}>{unit}</Text>
        </Text>
      </View>
    </View>
  );
}

function FacilityDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.facilityDetailRow}>
      <Text style={styles.facilityDetailLabel}>{label}</Text>
      <Text style={styles.facilityDetailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: screenContent,
  baseChip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.secondarySoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#a9e6dc',
    paddingHorizontal: 9,
    paddingVertical: 5,
    ...shadows.soft,
  },
  baseChipIcon: {
    width: 24,
    height: 24,
    flexShrink: 0,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondary,
  },
  baseChipText: {
    flexShrink: 1,
    minWidth: 0,
  },
  baseChipGlyph: {
    color: colors.white,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  baseChipValue: {
    color: '#0b7f70',
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
    lineHeight: 16,
  },
  baseChipLabel: {
    color: '#0b7f70',
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  roomFrame: {
    borderRadius: radius.xxl,
    backgroundColor: '#e7f6ff',
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.card,
  },
  roomScene: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.xxl,
    overflow: 'hidden',
  },
  roomTop: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    top: spacing.sm,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  roomTitleOverlay: {
    backgroundColor: colors.surfaceGlassStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...shadows.soft,
  },
  roomEyebrow: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 1.3,
  },
  roomTitle: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  roomHint: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
    backgroundColor: colors.surfaceGlassStrong,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  roomHintText: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  roomShine: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: spacing.sm,
    height: 1,
    backgroundColor: colors.highlight,
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.xs,
  },
  quickRowStacked: {
    flexDirection: 'column',
  },
  quickTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    ...shadows.soft,
  },
  quickTileStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  quickIcon: {
    width: 26,
    height: 26,
    flexShrink: 0,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickText: {
    flexShrink: 1,
    minWidth: 0,
  },
  quickGlyph: {
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  quickLabel: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  quickValue: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
  },
  quickUnit: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  quickAction: {
    flex: 1.1,
  },
  quickActionStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  closeButton: {
    width: 34,
    height: 34,
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryPale,
    borderWidth: 1,
    borderColor: colors.border,
  },
  closeText: {
    color: colors.textMuted,
    fontSize: typography.heading.fontSize,
    fontWeight: '800',
    marginTop: -2,
  },
  characterHero: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  characterHeroStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  portraitFrame: {
    width: 120,
    height: 132,
    flexShrink: 0,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  characterHeroBody: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  characterDescription: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 19,
  },
  characterLevelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  characterLevel: {
    flexShrink: 1,
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  characterLevelMeta: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statsStacked: {
    flexDirection: 'column',
  },
  statTileStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
    width: '100%',
  },
  note: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  action: {
    flex: 1,
  },
  actionStacked: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 'auto',
  },
  feedback: {
    color: colors.primaryDark,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  facilityHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  facilityHeroStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  facilityIconLarge: {
    width: 72,
    height: 72,
    flexShrink: 0,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondarySoft,
    borderWidth: 1,
    borderColor: '#a9e6dc',
  },
  facilityIconLargeText: {
    color: colors.secondary,
    fontSize: typography.display.fontSize,
    fontWeight: '900',
  },
  facilityHeroBody: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  facilityStatus: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  facilityDetails: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  facilityDetailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceAlt,
  },
  facilityDetailLabel: {
    flexShrink: 1,
    minWidth: 0,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
  },
  facilityDetailValue: {
    flexShrink: 1,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  rail: {
    gap: spacing.sm,
    paddingVertical: 2,
    paddingRight: spacing.xs,
  },
  unitCard: {
    width: 128,
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  unitCardLarge: {
    width: 168,
  },
  facilityCard: {
    width: 140,
  },
  unitCardSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondarySoft,
  },
  pressed: {
    opacity: 0.8,
  },
  pressedScale: {
    transform: [{ scale: 0.98 }],
  },
  unitName: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    textAlign: 'center',
  },
  unitMeta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  facilityIcon: {
    width: 58,
    height: 58,
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  facilityIconActive: {
    backgroundColor: colors.secondarySoft,
    borderColor: '#a9e6dc',
  },
  facilityIconText: {
    color: colors.secondary,
    fontSize: typography.title.fontSize,
    fontWeight: '900',
  },
});
