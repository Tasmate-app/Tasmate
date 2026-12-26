import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CRYSTAL_SYNTHESIS_SHARDS,
  CRYSTAL_TYPE_ICONS,
  CRYSTAL_TYPE_LABELS,
  ITEM_RARITIES,
  SYNTHESIZABLE_CRYSTAL_TYPES,
  crystalSynthesisRecipe,
  getItemDefinition,
  planCrystalSynthesis,
  planStardustSynthesis,
} from '@tasmate/core';
import type { CrystalType, ItemRarity, MaterialId } from '@tasmate/types';
import { useMobileAppStore } from '../stores/appStore';
import {
  Badge,
  ChipGroup,
  GameButton,
  Panel,
  ScreenBackground,
  ScreenHeader,
  screenContent,
} from '../ui';
import { DECORATIVE_GLYPH_MAX_FONT_SCALE } from '../theme/largeText';
import {
  colors,
  typography,
  radius,
  shadows,
  spacing,
  withAlpha,
} from '../theme/tokens';

const SHARD_ITEM_IDS: readonly MaterialId[] = ['shard_sun', 'shard_moon', 'shard_star'];

const RARITY_COLORS: Record<ItemRarity, string> = {
  N: colors.textMuted,
  R: colors.primaryDark,
  SR: colors.accent,
  SSR: colors.orange,
  UR: colors.danger,
};

function rarityTone(
  rarity: ItemRarity,
): 'neutral' | 'primary' | 'accent' | 'warning' | 'danger' {
  switch (rarity) {
    case 'R':
      return 'primary';
    case 'SR':
      return 'accent';
    case 'SSR':
      return 'warning';
    case 'UR':
      return 'danger';
    default:
      return 'neutral';
  }
}

interface Feedback {
  tone: 'success' | 'error';
  message: string;
}

function failureMessage(plan: ReturnType<typeof planCrystalSynthesis>): string {
  const missingShard = plan.missing.some(
    (entry) => entry.itemId === plan.recipe.shardItemId,
  );
  const missingCoin = plan.missing.some((entry) => entry.itemId === 'coin');
  if (missingShard && missingCoin) return 'かけらと硬貨が足りません。';
  if (missingShard) return 'かけらが足りません。';
  if (missingCoin) return '硬貨が足りません。';
  return '合成できませんでした。';
}

/** 合成（かけらと硬貨から結晶を作る） */
export function SynthesisScreen() {
  const itemInventory = useMobileAppStore((s) => s.itemInventory);
  const synthesizeCrystal = useMobileAppStore((s) => s.synthesizeCrystal);
  const synthesizeStardust = useMobileAppStore((s) => s.synthesizeStardust);
  const [selectedType, setSelectedType] = useState<CrystalType>('knowledge_crystal');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [stardustFeedback, setStardustFeedback] = useState<Feedback | null>(null);

  const handleSynthesize = (type: CrystalType, rarity: ItemRarity) => {
    const crystal = getItemDefinition(crystalSynthesisRecipe(type, rarity).crystalItemId);
    if (synthesizeCrystal(type, rarity)) {
      setFeedback({
        tone: 'success',
        message: `${crystal?.name ?? '結晶'}を合成しました。`,
      });
      return;
    }

    const plan = planCrystalSynthesis(
      type,
      rarity,
      useMobileAppStore.getState().itemInventory,
    );
    setFeedback({ tone: 'error', message: failureMessage(plan) });
  };

  const selectedShardId = CRYSTAL_SYNTHESIS_SHARDS[selectedType];
  const selectedShard = getItemDefinition(selectedShardId);

  const stardustPlan = planStardustSynthesis(itemInventory);
  const stardustRecipe = stardustPlan.recipe;
  const stardustShard = getItemDefinition(stardustRecipe.shardItemId);
  const stardustItem = getItemDefinition(stardustRecipe.stardustItemId);
  const ownedStardustShard = itemInventory[stardustRecipe.shardItemId] ?? 0;
  const ownedStardust = itemInventory[stardustRecipe.stardustItemId] ?? 0;

  const handleSynthesizeStardust = () => {
    if (synthesizeStardust()) {
      setStardustFeedback({
        tone: 'success',
        message: `${stardustItem?.name ?? '星屑'}を合成しました。`,
      });
      return;
    }
    setStardustFeedback({ tone: 'error', message: '星のかけらが足りません。' });
  };

  return (
    <ScreenBackground>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="SYNTHESIS / CRYSTALS"
          title="合成"
          subtitle="集めたかけらと硬貨から、上限解放に使う結晶を作れます。"
          right={
            <View style={styles.coinChip}>
              <Text
                style={styles.coinIcon}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                🪙
              </Text>
              <Text style={styles.coinValue}>{itemInventory['coin'] ?? 0}</Text>
            </View>
          }
        />

        <Panel title="かけら" eyebrow="MATERIALS" tone="primary">
          <View style={styles.materialRow}>
            {SHARD_ITEM_IDS.map((itemId) => {
              const definition = getItemDefinition(itemId);
              return (
                <View key={itemId} style={styles.materialTile}>
                  <Text
                    style={styles.materialIcon}
                    maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
                  >
                    {definition?.icon}
                  </Text>
                  <Text style={styles.materialName}>{definition?.name}</Text>
                  <Text style={styles.materialValue}>{itemInventory[itemId] ?? 0}</Text>
                </View>
              );
            })}
          </View>
        </Panel>

        {feedback !== null && (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.feedback,
              feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                feedback.tone === 'success'
                  ? styles.feedbackTextSuccess
                  : styles.feedbackTextError,
              ]}
            >
              {feedback.message}
            </Text>
          </View>
        )}

        <Panel
          title="結晶を合成"
          eyebrow="WORKBENCH"
          tone="accent"
          subtitle={`${selectedShard?.icon ?? ''} ${selectedShard?.name ?? ''}と硬貨を消費します。`}
        >
          <ChipGroup
            options={SYNTHESIZABLE_CRYSTAL_TYPES.map((type) => ({
              value: type,
              label: CRYSTAL_TYPE_LABELS[type],
            }))}
            selected={[selectedType]}
            onToggle={(value) => setSelectedType(value as CrystalType)}
            accessibilityLabel="結晶の種類"
          />

          <View style={styles.selectedHead}>
            <View style={styles.selectedIcon}>
              <Text
                style={styles.selectedIconText}
                maxFontSizeMultiplier={DECORATIVE_GLYPH_MAX_FONT_SCALE}
              >
                {CRYSTAL_TYPE_ICONS[selectedType]}
              </Text>
            </View>
            <View style={styles.selectedText}>
              <Text style={styles.selectedTitle}>{CRYSTAL_TYPE_LABELS[selectedType]}</Text>
              <Text style={styles.selectedMeta}>
                必要かけら: {selectedShard?.name} / 硬貨
              </Text>
            </View>
          </View>

          <View style={styles.recipeList}>
            {ITEM_RARITIES.map((rarity) => {
              const plan = planCrystalSynthesis(selectedType, rarity, itemInventory);
              const { recipe } = plan;
              const crystal = getItemDefinition(recipe.crystalItemId);
              const shard = getItemDefinition(recipe.shardItemId);
              const ownedShard = itemInventory[recipe.shardItemId] ?? 0;
              const ownedCoin = itemInventory['coin'] ?? 0;
              const ownedCrystal = itemInventory[recipe.crystalItemId] ?? 0;
              const rarityColor = RARITY_COLORS[rarity];

              return (
                <View
                  key={rarity}
                  style={[styles.recipe, { borderColor: withAlpha(rarityColor, 0.35) }]}
                >
                  <View style={styles.recipeHead}>
                    <Badge label={rarity} tone={rarityTone(rarity)} />
                    <Text style={styles.recipeName}>
                      {crystal?.name ?? recipe.crystalItemId}
                    </Text>
                    <Text style={styles.recipeOwned}>所持 {ownedCrystal}</Text>
                  </View>

                  <View style={styles.costList}>
                    <Text
                      style={[
                        styles.costLine,
                        ownedShard < recipe.shardQuantity ? styles.costMissing : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.costStrong,
                          ownedShard < recipe.shardQuantity ? styles.costStrongMissing : null,
                        ]}
                      >
                        {shard?.icon} {shard?.name} {recipe.shardQuantity}
                      </Text>
                      {`  / 所持 ${ownedShard}`}
                    </Text>
                    <Text
                      style={[
                        styles.costLine,
                        ownedCoin < recipe.coinQuantity ? styles.costMissing : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.costStrong,
                          ownedCoin < recipe.coinQuantity ? styles.costStrongMissing : null,
                        ]}
                      >
                        🪙 硬貨 {recipe.coinQuantity}
                      </Text>
                      {`  / 所持 ${ownedCoin}`}
                    </Text>
                  </View>

                  <GameButton
                    label="合成する"
                    size="sm"
                    onPress={() => handleSynthesize(selectedType, rarity)}
                    disabled={!plan.canSynthesize}
                    accessibilityLabel={`${crystal?.name ?? recipe.crystalItemId}を合成`}
                  />
                </View>
              );
            })}
          </View>
        </Panel>

        <Panel
          title="星屑を合成"
          eyebrow="WORKBENCH"
          tone="primary"
          subtitle="余った星のかけらから、レベルアップに使う星屑を作れます。"
        >
          {stardustFeedback !== null && (
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.feedback,
                stardustFeedback.tone === 'success'
                  ? styles.feedbackSuccess
                  : styles.feedbackError,
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  stardustFeedback.tone === 'success'
                    ? styles.feedbackTextSuccess
                    : styles.feedbackTextError,
                ]}
              >
                {stardustFeedback.message}
              </Text>
            </View>
          )}

          <View style={styles.stardustRecipe}>
            <View style={styles.stardustFlow}>
              <Text
                style={[
                  styles.stardustLine,
                  ownedStardustShard < stardustRecipe.shardQuantity
                    ? styles.costMissing
                    : null,
                ]}
              >
                <Text
                  style={[
                    styles.costStrong,
                    ownedStardustShard < stardustRecipe.shardQuantity
                      ? styles.costStrongMissing
                      : null,
                  ]}
                >
                  {stardustShard?.icon} {stardustShard?.name} {stardustRecipe.shardQuantity}
                </Text>
                {`  / 所持 ${ownedStardustShard}`}
              </Text>
              <Text style={styles.stardustArrow}>→</Text>
              <Text style={styles.stardustLine}>
                <Text style={styles.costStrong}>
                  {stardustItem?.icon} {stardustItem?.name} {stardustRecipe.stardustQuantity}
                </Text>
                {`  / 所持 ${ownedStardust}`}
              </Text>
            </View>

            <GameButton
              label="合成する"
              size="sm"
              onPress={handleSynthesizeStardust}
              disabled={!stardustPlan.canSynthesize}
              accessibilityLabel={`${stardustItem?.name ?? '星屑'}を合成`}
            />
          </View>
        </Panel>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: screenContent,
  coinChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    ...shadows.soft,
  },
  coinIcon: {
    fontSize: typography.caption.fontSize,
  },
  coinValue: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  materialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  materialTile: {
    flexGrow: 1,
    flexBasis: 84,
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.sm,
  },
  materialIcon: {
    fontSize: typography.heading.fontSize,
  },
  materialName: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  materialValue: {
    color: colors.text,
    fontSize: typography.body.fontSize,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  feedback: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.sm,
  },
  feedbackSuccess: {
    borderColor: '#a9ecd1',
    backgroundColor: colors.successSoft,
  },
  feedbackError: {
    borderColor: '#f5b5c4',
    backgroundColor: colors.dangerSoft,
  },
  feedbackText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
  },
  feedbackTextSuccess: {
    color: colors.successInk,
  },
  feedbackTextError: {
    color: colors.dangerInk,
  },
  selectedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectedIcon: {
    width: 44,
    height: 44,
    flexShrink: 0,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  selectedIconText: {
    fontSize: typography.heading.fontSize,
  },
  selectedText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  selectedTitle: {
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
  selectedMeta: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  recipeList: {
    gap: spacing.sm,
  },
  recipe: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    ...shadows.soft,
  },
  recipeHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  recipeName: {
    flex: 1,
    minWidth: 0,
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
  },
  recipeOwned: {
    flexShrink: 0,
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  costList: {
    gap: 2,
  },
  costLine: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  costStrong: {
    color: colors.text,
    fontWeight: '900',
  },
  costStrongMissing: {
    color: colors.dangerInk,
  },
  costMissing: {
    color: colors.dangerInk,
  },
  stardustRecipe: {
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.sm,
    ...shadows.soft,
  },
  stardustFlow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  stardustLine: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
  },
  stardustArrow: {
    color: colors.textMuted,
    fontSize: typography.bodySmall.fontSize,
    fontWeight: '900',
  },
});
