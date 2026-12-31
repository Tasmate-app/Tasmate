import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { colors, cssVariables, easing, easingBezier } from '@tasmate/design-tokens';

function readRepoFile(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');
}

const STATUS_BORDER_TOKENS = [
  ['successBorder', '--color-success-border'],
  ['successBorderStrong', '--color-success-border-strong'],
  ['warningBorder', '--color-warning-border'],
  ['dangerBorder', '--color-danger-border'],
  ['dangerBorderStrong', '--color-danger-border-strong'],
  ['accentBorder', '--color-accent-border'],
  ['goldBorder', '--color-gold-border'],
  ['goldBorderStrong', '--color-gold-border-strong'],
  ['pinkBorder', '--color-pink-border'],
] as const;

describe('design tokens の利用', () => {
  it('semantic border トークンが colors / cssVariables / tokens.css に同期している', () => {
    const tokensCss = readRepoFile('src/styles/tokens.css');
    const declared = new Map<string, string>();
    for (const match of tokensCss.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      declared.set(match[1], match[2].trim());
    }

    for (const [colorKey, cssVar] of STATUS_BORDER_TOKENS) {
      expect(colors[colorKey], colorKey).toMatch(/^#[0-9a-f]{6}$/);
      expect(cssVariables[cssVar], cssVar).toBe(colors[colorKey]);
      expect(declared.get(cssVar)?.toLowerCase(), cssVar).toBe(colors[colorKey].toLowerCase());
    }
  });

  it('到着イージングの CSS / Native 制御点 / tokens.css が同期している', () => {
    const tokensCss = readRepoFile('src/styles/tokens.css');
    const declared = new Map<string, string>();
    for (const match of tokensCss.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      declared.set(match[1], match[2].trim());
    }

    expect(easing.pop).toBe(`cubic-bezier(${easingBezier.pop.join(', ')})`);
    expect(cssVariables['--ease-pop']).toBe(easing.pop);
    expect(cssVariables['--ease-smooth']).toBe(easing.smooth);
    expect(declared.get('--ease-pop')).toBe(easing.pop);
    expect(declared.get('--ease-smooth')).toBe(easing.smooth);
  });

  it('global.css の border 宣言に生の HEX 色を使わない', () => {
    const css = readRepoFile('src/styles/global.css');
    const offenders = css.split(/\r?\n/).flatMap((line, index) => {
      if (!/^\s*border(?:-[a-z]+)?\s*:/.test(line)) return [];
      if (!/#[0-9a-fA-F]{3,8}\b/.test(line)) return [];
      return [`${index + 1}: ${line.trim()}`];
    });

    expect(offenders).toEqual([]);
  });

  it('Native の Home プリミティブに生の HEX / rgba 色がない', () => {
    const files = [
      'apps/mobile/src/ui/Badge.tsx',
      'apps/mobile/src/ui/GameButton.tsx',
      'apps/mobile/src/features/sortie/RewardResultPanel.tsx',
    ];
    const offenders: string[] = [];

    for (const file of files) {
      const source = readRepoFile(file);
      for (const match of source.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g)) {
        offenders.push(`${file}: ${match[0]}`);
      }
    }

    expect(offenders).toEqual([]);
  });

  it('Home の装飾 radius はトークンを使う', () => {
    const css = readRepoFile('src/styles/global.css');
    const selectors = [
      /\.game-brand__mark::after\s*\{([^}]*)\}/,
      /\.game-res__glyph\s*\{([^}]*)\}/,
      /\.game-nav-btn\[aria-current='page'\]::before\s*\{([^}]*)\}/,
    ];

    for (const selector of selectors) {
      const block = css.match(selector)?.[1] ?? '';
      expect(block).toMatch(/border-radius:\s*var\(--radius-[a-z]+\);/);
      expect(block).not.toMatch(/border-radius:\s*\d+px;/);
    }
  });
});
