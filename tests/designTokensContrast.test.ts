import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors, contrastPairs, cssVariables } from '@tasmate/design-tokens';

const MIN_TEXT_CONTRAST = 4.5;

function relativeLuminance(hex: string): number {
  const normalized = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`HEX 色を解釈できません: ${hex}`);
  }
  const channels = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('design tokens のコントラスト', () => {
  it.each(contrastPairs)(
    '$foreground on $background は通常サイズの AA を満たす',
    ({ foreground, background }) => {
      const ratio = contrastRatio(colors[foreground], colors[background]);
      expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
    },
  );

  it('Web の tokens.css フォールバックが cssVariables の HEX 色と一致する', () => {
    const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
    const declared = new Map<string, string>();
    for (const match of css.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
      declared.set(`--${match[1]}`, match[2].trim());
    }
    for (const [name, value] of Object.entries(cssVariables)) {
      if (!/^#[0-9a-fA-F]{6}$/.test(value)) continue;
      const fallback = declared.get(name);
      if (fallback === undefined) continue;
      expect(fallback.toLowerCase(), name).toBe(value.toLowerCase());
    }
  });

  it('global.css の文字色に生の semantic 色を使わない', () => {
    const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
    const rawTextColor = /^\s*color:\s*var\(--color-(?:success|warning|danger|accent|primary)\);/;
    const lines = css
      .split(/\r?\n/)
      .map((line, index) => ({ line, index: index + 1 }))
      .filter(({ line }) => rawTextColor.test(line));
    expect(lines).toEqual([]);
  });
});
