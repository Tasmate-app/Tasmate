import type { CSSProperties } from 'react';
import { attributePalette, colors, withAlpha } from '@tasmate/design-tokens';
import type { CharacterAttribute } from '../../types/index';

interface CharacterPortraitProps {
  attribute?: CharacterAttribute;
  size?: number;
  level?: number;
  selected?: boolean;
  className?: string;
}

/** 属性色の髪と顔で描くキャラクターイラスト（モバイル版 CharacterPortrait と同じ見た目） */
export function CharacterPortrait({
  attribute = 'none',
  size = 200,
  level,
  selected = false,
  className,
}: CharacterPortraitProps) {
  const palette = attributePalette[attribute];
  const style = {
    '--portrait-size': `${size}px`,
    '--portrait-color': palette.color,
    '--portrait-soft': palette.soft,
    '--portrait-deep': palette.deep,
    '--portrait-surface': colors.surface,
    '--portrait-gold': colors.gold,
    '--portrait-halo-border': withAlpha(palette.color, 0.24),
    '--portrait-halo-bg': withAlpha(palette.color, 0.07),
    '--portrait-halo-inner-border': withAlpha(palette.color, 0.18),
    '--portrait-floor': withAlpha(palette.color, 0.18),
    '--portrait-body-border': withAlpha(palette.color, 0.4),
    '--portrait-collar-border': withAlpha(palette.color, 0.22),
    '--portrait-body-line': withAlpha(palette.color, 0.3),
    '--portrait-head-border': withAlpha(palette.color, 0.35),
    '--portrait-crest-border': withAlpha(palette.color, 0.35),
  } as CSSProperties;

  return (
    <div
      className={`character-portrait${selected ? ' is-selected' : ''}${className ? ` ${className}` : ''}`}
      style={style}
      aria-hidden="true"
    >
      <span className="character-portrait__halo" />
      <span className="character-portrait__halo-inner" />
      <span className="character-portrait__floor" />
      <span className="character-portrait__body">
        <span className="character-portrait__collar" />
        <span className="character-portrait__body-line" />
      </span>
      <span className="character-portrait__hair-back" />
      <span className="character-portrait__head">
        <span className="character-portrait__eye character-portrait__eye--left" />
        <span className="character-portrait__eye character-portrait__eye--right" />
        <span className="character-portrait__blush character-portrait__blush--left" />
        <span className="character-portrait__blush character-portrait__blush--right" />
        <span className="character-portrait__mouth" />
      </span>
      <span className="character-portrait__fringe" />
      <span className="character-portrait__side-hair character-portrait__side-hair--left" />
      <span className="character-portrait__side-hair character-portrait__side-hair--right" />
      <span className="character-portrait__crest">
        <span className="character-portrait__crest-glyph">{palette.glyph}</span>
      </span>
      <span className="character-portrait__spark character-portrait__spark--left" />
      <span className="character-portrait__spark character-portrait__spark--right" />
      {level !== undefined && <span className="character-portrait__level">Lv.{level}</span>}
    </div>
  );
}
