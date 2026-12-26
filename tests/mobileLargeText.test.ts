import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DECORATIVE_GLYPH_MAX_FONT_SCALE,
  LARGE_TEXT_FONT_SCALE,
  isLargeText,
} from '../apps/mobile/src/theme/largeText';

function listMobileSources(): string[] {
  const roots = ['apps/mobile/src', 'apps/mobile/app'];
  const files: string[] = [];
  for (const root of roots) {
    const directory = fileURLToPath(new URL(`../${root}`, import.meta.url));
    const walk = (current: string) => {
      for (const entry of readdirSync(current)) {
        const fullPath = join(current, entry);
        if (statSync(fullPath).isDirectory()) {
          walk(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry)) {
          files.push(fullPath);
        }
      }
    };
    walk(directory);
  }
  return files;
}

describe('Nativeの文字拡大判定', () => {
  it('しきい値以上で大きな文字表示として扱う', () => {
    expect(isLargeText(1)).toBe(false);
    expect(isLargeText(LARGE_TEXT_FONT_SCALE - 0.01)).toBe(false);
    expect(isLargeText(LARGE_TEXT_FONT_SCALE)).toBe(true);
    expect(isLargeText(2)).toBe(true);
  });

  it('不正な拡大率は通常表示として扱う', () => {
    expect(isLargeText(Number.NaN)).toBe(false);
    expect(isLargeText(Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('装飾グリフの上限は大きな文字表示のしきい値より小さい', () => {
    expect(DECORATIVE_GLYPH_MAX_FONT_SCALE).toBeGreaterThan(1);
    expect(DECORATIVE_GLYPH_MAX_FONT_SCALE).toBeLessThan(LARGE_TEXT_FONT_SCALE);
  });
});

describe('Nativeの文字拡大を制限しない', () => {
  const sources = listMobileSources().map((file) => ({
    relativePath: file.replace(/\\/g, '/').split('/apps/mobile/')[1] ?? file,
    source: readFileSync(file, 'utf8'),
  }));

  it('意味のあるテキストを numberOfLines で省略しない', () => {
    const violations = sources
      .filter(({ source }) => /\bnumberOfLines\b/.test(source))
      .map(({ relativePath }) => relativePath);
    expect(violations).toEqual([]);
  });

  it('フォント拡大を無効化しない', () => {
    const violations = sources
      .filter(({ source }) => /allowFontScaling\s*[=:]\s*\{?\s*false\b/.test(source))
      .map(({ relativePath }) => relativePath);
    expect(violations).toEqual([]);
  });

  it('maxFontSizeMultiplier は装飾グリフの定数のみを使う', () => {
    const violations: string[] = [];
    for (const { relativePath, source } of sources) {
      for (const match of source.matchAll(/maxFontSizeMultiplier\s*=\s*\{?([^}\n]+)\}?/g)) {
        if (match[1].trim() !== 'DECORATIVE_GLYPH_MAX_FONT_SCALE') {
          violations.push(`${relativePath}: ${match[0].trim()}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
