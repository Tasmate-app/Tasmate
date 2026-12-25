/** 初回ルート読み込み中に表示するフォールバック */
export function RouteHydrateFallback() {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      読み込み中…
    </div>
  );
}
