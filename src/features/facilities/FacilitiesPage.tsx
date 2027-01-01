import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { colors } from '@tasmate/design-tokens';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { StatTile } from '../../components/ui/StatTile';
import {
  currencyCapForFacilities,
  facilityLevelFactor,
  facilityMaxProductionUpgradeCost,
  facilityUpgradeCost,
  formatFacilityProduction,
  normalizeMaxProductionLevel,
} from '../../domain/facility';
import { FACILITY_DEFINITIONS } from '../../data/seed';
import { useAppStore } from '../../stores/appStore';

interface FacilitiesLocationState {
  selectedId?: string;
}

function getInitialSelectedId(state: unknown, definitionIds: string[]): string | null {
  if (typeof state === 'object' && state !== null) {
    const selectedId = (state as FacilitiesLocationState).selectedId;
    if (typeof selectedId === 'string' && definitionIds.includes(selectedId)) {
      return selectedId;
    }
  }
  return null;
}

/** 施設（ゲーム内の施設画面。一覧→詳細） */
export function FacilitiesPage() {
  const facilities = useAppStore((s) => s.facilities);
  const inventory = useAppStore((s) => s.inventory);
  const upgradeFacility = useAppStore((s) => s.upgradeFacility);
  const upgradeFacilityMaxProduction = useAppStore((s) => s.upgradeFacilityMaxProduction);
  const toggleFacility = useAppStore((s) => s.toggleFacility);
  const location = useLocation();

  const [selectedId, setSelectedId] = useState<string | null>(() =>
    getInitialSelectedId(
      location.state,
      facilities.map((f) => f.definitionId),
    ),
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const owned = facilities.find((f) => f.definitionId === selectedId) ?? null;
  const definition =
    owned !== null
      ? (FACILITY_DEFINITIONS.find((d) => d.id === owned.definitionId) ?? null)
      : null;

  const isCurrencyFacility = definition?.type === 'currency';
  const ownedMaxProductionLevel =
    owned !== null ? normalizeMaxProductionLevel(owned.maxProductionLevel) : 1;
  const currencyCap = currencyCapForFacilities(facilities, FACILITY_DEFINITIONS);
  const activeFacilities = facilities.filter((f) => f.enabled).length;

  const handleUpgrade = (definitionId: string) => {
    const ok = upgradeFacility(definitionId);
    setFeedback(ok ? '生産効率を強化しました！' : '通貨が足りないため強化できません。');
  };

  const handleUpgradeMaxProduction = (definitionId: string) => {
    const ok = upgradeFacilityMaxProduction(definitionId);
    setFeedback(
      ok
        ? '最大生産量を強化しました！'
        : '通貨が足りないため最大生産量を強化できません。',
    );
  };

  return (
    <div className="game-screen">
      <div className="game-container">
        {owned === null || definition === null ? (
          <>
            <ScreenHeader
              title="施設"
              subtitle="施設を選ぶと詳細画面が開きます。施設は作業中に通貨や素材を生産します。"
            />
            <div className="stat-row">
              <StatTile label="稼働中" value={`${activeFacilities}`} glyph="⌂" tone={colors.secondary} />
              <StatTile label="施設数" value={`${facilities.length}`} glyph="⬢" />
              <StatTile label="所持通貨" value={`${inventory.currency}`} glyph="◈" tone={colors.primaryDark} />
            </div>
            <ul className="list menu-list">
              {facilities.map((f) => {
                const def = FACILITY_DEFINITIONS.find((d) => d.id === f.definitionId);
                return (
                  <li key={f.definitionId}>
                    <button
                      type="button"
                      className="menu-card"
                      onClick={() => {
                        setSelectedId(f.definitionId);
                        setFeedback(null);
                      }}
                    >
                      <span className="unit-avatar unit-avatar--facility" aria-hidden="true">
                        {def?.type === 'currency' ? '◉' : '⬢'}
                      </span>
                      <span className="unit-body">
                        <span className="list-item__title">
                          {def?.name ?? f.definitionId}{' '}
                          <span className="unit-lv">生産効率 Lv.{f.level}</span>
                          {def?.type === 'currency' && (
                            <>
                              {' '}
                              <span className="unit-lv">
                                最大生産量 Lv.{normalizeMaxProductionLevel(f.maxProductionLevel)}
                              </span>
                            </>
                          )}{' '}
                          <Badge tone={f.enabled ? 'running' : undefined}>
                            {f.enabled ? '稼働中' : '停止中'}
                          </Badge>
                        </span>
                        <span className="list-item__meta">
                          {def !== undefined ? formatFacilityProduction(def, f.level) : ''}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <div className="game-screen__head">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSelectedId(null);
                  setFeedback(null);
                }}
              >
                ← 施設一覧に戻る
              </button>
            </div>
            <Card title={definition.name}>
              <p className="list-item__meta">
                <Badge tone={owned.enabled ? 'running' : undefined}>
                  {owned.enabled ? '稼働中' : '停止中'}
                </Badge>
              </p>
              <p className="list-item__meta">{definition.description}</p>
              <dl className="companion-status__rows">
                <div>
                  <dt>生産効率</dt>
                  <dd>Lv.{owned.level}</dd>
                </div>
                {isCurrencyFacility && (
                  <div>
                    <dt>最大生産量</dt>
                    <dd>Lv.{ownedMaxProductionLevel}</dd>
                  </div>
                )}
                <div>
                  <dt>現在の生産量</dt>
                  <dd>{formatFacilityProduction(definition, owned.level)}</dd>
                </div>
                <div>
                  <dt>レベル補正</dt>
                  <dd>×{facilityLevelFactor(owned.level).toFixed(1)}</dd>
                </div>
                {isCurrencyFacility && (
                  <div>
                    <dt>1セッションの通貨上限</dt>
                    <dd>{currencyCap}通貨</dd>
                  </div>
                )}
                <div>
                  <dt>強化コスト（生産効率）</dt>
                  <dd>通貨 {facilityUpgradeCost(owned.level)}</dd>
                </div>
                {isCurrencyFacility && (
                  <div>
                    <dt>強化コスト（最大生産量）</dt>
                    <dd>通貨 {facilityMaxProductionUpgradeCost(ownedMaxProductionLevel)}</dd>
                  </div>
                )}
                <div>
                  <dt>所持通貨</dt>
                  <dd>{inventory.currency}</dd>
                </div>
              </dl>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn"
                  disabled={inventory.currency < facilityUpgradeCost(owned.level)}
                  onClick={() => handleUpgrade(owned.definitionId)}
                >
                  生産効率を強化（通貨 {facilityUpgradeCost(owned.level)}）
                </button>
                {isCurrencyFacility && (
                  <button
                    type="button"
                    className="btn"
                    disabled={
                      inventory.currency <
                      facilityMaxProductionUpgradeCost(ownedMaxProductionLevel)
                    }
                    onClick={() => handleUpgradeMaxProduction(owned.definitionId)}
                  >
                    最大生産量を強化（通貨{' '}
                    {facilityMaxProductionUpgradeCost(ownedMaxProductionLevel)}）
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => toggleFacility(owned.definitionId)}
                >
                  {owned.enabled ? '稼働を停止する' : '稼働を再開する'}
                </button>
              </div>
              {feedback !== null && (
                <p className="list-item__meta" role="status">
                  {feedback}
                </p>
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
