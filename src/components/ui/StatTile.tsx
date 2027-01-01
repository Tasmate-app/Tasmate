import type { CSSProperties } from 'react';
import { colors, withAlpha } from '@tasmate/design-tokens';

interface StatTileProps {
  label: string;
  value: string;
  tone?: string;
  glyph?: string;
}

/** 数値サマリーのタイル。Native の StatTile と同じ構成で、左のマークとグリフで項目を示す */
export function StatTile({ label, value, tone = colors.text, glyph }: StatTileProps) {
  const style = {
    '--stat-tone': tone,
    '--stat-tone-soft': withAlpha(tone, 0.12),
  } as CSSProperties;

  return (
    <div className="stat-tile" style={style}>
      <div className="stat-tile__label-row">
        {glyph !== undefined && (
          <span className="stat-tile__glyph" aria-hidden="true">
            {glyph}
          </span>
        )}
        <span className="stat-tile__label">{label}</span>
      </div>
      <strong className="stat-tile__value">{value}</strong>
    </div>
  );
}
