/**
 * 端末のフォント拡大率から大きな文字表示が必要かを判定する純粋ヘルパー。
 * UI から切り離してテストできるよう react-native に依存させない。
 */
export const LARGE_TEXT_FONT_SCALE = 1.3;

/**
 * 装飾用グリフだけに適用する上限。意味を持つテキストには使わない。
 * 固定サイズのアイコンボックス内でグリフが崩れない範囲に収める。
 */
export const DECORATIVE_GLYPH_MAX_FONT_SCALE = 1.2;

export function isLargeText(fontScale: number): boolean {
  return Number.isFinite(fontScale) && fontScale >= LARGE_TEXT_FONT_SCALE;
}
