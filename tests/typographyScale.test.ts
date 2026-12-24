import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cssVariables, typography } from '@tasmate/design-tokens';

const MIN_FONT_SIZE = 12;
const typographyRoles = Object.keys(typography) as Array<keyof typeof typography>;

function toCssSuffix(role: string): string {
  return role.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`);
}

function readRepoFile(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');
}

function listSourceFiles(relativePath: string): string[] {
  const root = fileURLToPath(new URL(`../${relativePath}`, import.meta.url));
  const files: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory)) {
      const fullPath = join(directory, entry);
      if (statSync(fullPath).isDirectory()) {
        walk(fullPath);
      } else if (/\.(ts|tsx)$/.test(entry)) {
        files.push(fullPath);
      }
    }
  };
  walk(root);
  return files;
}

describe('タイポグラフィスケール', () => {
  it('全ロールが12px以上で、行送りが文字サイズ以上', () => {
    for (const role of typographyRoles) {
      const { fontSize, lineHeight } = typography[role];
      expect(fontSize, role).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
      expect(lineHeight, role).toBeGreaterThanOrEqual(fontSize);
    }
  });

  it('CSS 変数は typography ロールのみを持ち、旧 fontSize キーを含まない', () => {
    const legacyKeys = Object.keys(cssVariables).filter((name) => name.startsWith('--font-size-'));
    expect(legacyKeys).toEqual([]);

    for (const role of typographyRoles) {
      const suffix = toCssSuffix(role);
      expect(cssVariables[`--font-${suffix}`], role).toBe(`${typography[role].fontSize}px`);
      expect(cssVariables[`--line-height-${suffix}`], role).toBe(
        `${typography[role].lineHeight}px`,
      );
    }
  });

  it('tokens.css のフォールバックが typography と一致する', () => {
    const css = readRepoFile('src/styles/tokens.css');
    const declared = new Map<string, string>();
    for (const match of css.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      declared.set(match[1], match[2].trim());
    }

    const legacyKeys = [...declared.keys()].filter((name) => name.startsWith('--font-size-'));
    expect(legacyKeys).toEqual([]);

    for (const role of typographyRoles) {
      const suffix = toCssSuffix(role);
      expect(declared.get(`--font-${suffix}`), role).toBe(`${typography[role].fontSize}px`);
      expect(declared.get(`--line-height-${suffix}`), role).toBe(
        `${typography[role].lineHeight}px`,
      );
    }
  });

  it('global.css の font-size は typography ロール変数のみを使う', () => {
    const css = readRepoFile('src/styles/global.css');
    const allowed = new Set(typographyRoles.map((role) => `var(--font-${toCssSuffix(role)})`));
    const invalid: string[] = [];
    let count = 0;

    for (const match of css.matchAll(/font-size\s*:\s*([^;]+);/g)) {
      count += 1;
      const value = match[1].trim();
      if (!allowed.has(value)) invalid.push(value);
    }

    expect(count).toBeGreaterThan(0);
    expect(invalid).toEqual([]);
  });

  it('Native の fontSize は typography ロールの fontSize のみを使う', () => {
    const files = [...listSourceFiles('apps/mobile/src'), ...listSourceFiles('apps/mobile/app')];
    const allowedValue = /^typography\.(display|title|heading|body|bodySmall|label|caption)\.fontSize$/;
    const invalid: string[] = [];
    let count = 0;

    for (const file of files) {
      const relativePath = file.replace(/\\/g, '/').split('/apps/mobile/')[1] ?? file;
      const source = readFileSync(file, 'utf8');
      const stripped = source.replace(/fontSize\s*:\s*typography\.\w+\.fontSize/g, () => {
        count += 1;
        return '';
      });

      let remaining = stripped;
      for (const match of source.matchAll(/fontSize\s*:\s*([^,\n}]+)/g)) {
        if (!allowedValue.test(match[1].trim())) {
          invalid.push(`${relativePath}: ${match[0].trim()}`);
        }
      }
      remaining = remaining.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      if (/\bfontSize\b/.test(remaining)) {
        invalid.push(`${relativePath}: typography ロール以外の fontSize 参照`);
      }
    }

    expect(count).toBeGreaterThan(0);
    expect(invalid).toEqual([]);
  });
});
