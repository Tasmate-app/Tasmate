import type { ReactNode } from 'react';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  className?: string;
}

/** 画面ヘッダー。Native の ScreenHeader と同じくタイトル・サブタイトル・右要素だけを並べる */
export function ScreenHeader({ title, subtitle, right, className }: ScreenHeaderProps) {
  return (
    <header className={className === undefined ? 'screen-header' : `screen-header ${className}`}>
      <div className="screen-header__text">
        <h1 className="screen-header__title">{title}</h1>
        {subtitle !== undefined && <p className="screen-header__subtitle">{subtitle}</p>}
      </div>
      {right !== undefined && <div className="screen-header__right">{right}</div>}
    </header>
  );
}
