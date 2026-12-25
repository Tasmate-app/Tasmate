import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

function readRepoFile(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');
}

describe('Home のアクセントレール', () => {
  it('パーティ枠とクエストカードは左 4px のレールを使う', () => {
    const css = readRepoFile('src/styles/global.css');
    const partySlot = css.match(/\.party-slot\s*\{([^}]*)\}/)?.[1] ?? '';
    const quest = css.match(/\.quest-list \.quest\s*\{([^}]*)\}/)?.[1] ?? '';

    expect(partySlot).toContain('border-left: 4px solid var(--attr);');
    expect(partySlot).not.toMatch(/border-top:\s*[2-9]\d*px/);
    expect(quest).toContain('border-left: 4px solid var(--color-sky);');
  });
});
