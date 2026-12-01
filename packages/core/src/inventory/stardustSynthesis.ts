import type { ItemInventory, ItemStack } from '@tasmate/types';
import { STARDUST_ITEM_ID, consumeItems } from './inventoryManager';

/** 星のかけらから星屑を作るレシピ。星屑は育成素材として価値が高いため多めに要求する */
export const STARDUST_SYNTHESIS_RECIPE = {
  shardItemId: 'shard_star',
  shardQuantity: 10,
  stardustItemId: STARDUST_ITEM_ID,
  stardustQuantity: 1,
} as const;

export interface StardustSynthesisRecipe {
  shardItemId: string;
  shardQuantity: number;
  stardustItemId: string;
  stardustQuantity: number;
  /** 合成時にまとめて消費するスタック */
  items: ItemStack[];
}

export interface StardustSynthesisPlan {
  recipe: StardustSynthesisRecipe;
  canSynthesize: boolean;
  missing: Array<{ itemId: string; required: number; owned: number }>;
}

/** 星屑合成のレシピを返す */
export function stardustSynthesisRecipe(): StardustSynthesisRecipe {
  return {
    ...STARDUST_SYNTHESIS_RECIPE,
    items: [
      {
        itemId: STARDUST_SYNTHESIS_RECIPE.shardItemId,
        quantity: STARDUST_SYNTHESIS_RECIPE.shardQuantity,
      },
    ],
  };
}

/** 現在の所持数で星屑を合成できるか、不足している素材を返す */
export function planStardustSynthesis(inventory: ItemInventory): StardustSynthesisPlan {
  const recipe = stardustSynthesisRecipe();
  const result = consumeItems(inventory, recipe.items);
  if (result.ok) {
    return { recipe, canSynthesize: true, missing: [] };
  }
  return { recipe, canSynthesize: false, missing: result.missing };
}
