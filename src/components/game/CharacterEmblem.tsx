import type { CSSProperties } from 'react';
import { attributePalette, colors, withAlpha } from '@tasmate/design-tokens';
import type { CharacterAttribute } from '../../types/index';

interface CharacterEmblemProps {
  attribute?: CharacterAttribute;
  size?: number;
  selected?: boolean;
  level?: number;
  className?: string;
}

/** 属性グリフを中央に置いた円形アイコン（モバイル版 CharacterEmblem と同じ見た目） */
export function CharacterEmblem({
  attribute = 'none',
  size = 44,
  selected = false,
  level,
  className,
}: CharacterEmblemProps) {
  const palette = attributePalette[attribute];
  const ring = Math.max(6, Math.round(size * 0.14));
  const style = {
    '--emblem-size': `${size}px`,
    '--emblem-ring': `${ring}px`,
    '--emblem-color': palette.color,
    '--emblem-soft': palette.soft,
    '--emblem-deep': palette.deep,
    '--emblem-inner-border': withAlpha(palette.color, 0.3),
    '--emblem-surface': colors.surface,
  } as CSSProperties;

  return (
    <span
      className={`character-emblem${selected ? ' is-selected' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      aria-hidden="true"
    >
      <span className="character-emblem__inner">
        <span className="character-emblem__glyph">{palette.glyph}</span>
      </span>
      <span className="character-emblem__spark" />
      {level !== undefined && <span className="character-emblem__level">Lv.{level}</span>}
    </span>
  );
}
