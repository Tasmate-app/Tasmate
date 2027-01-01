import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { RewardHistory } from '../house/RewardHistory';
import { InventoryPanel } from './InventoryPanel';

/** かばん画面。所持素材と報酬履歴を確認する。 */
export function StoragePage() {
  return (
    <div className="game-screen">
      <div className="game-container">
        <ScreenHeader
          title="かばん"
          subtitle="所持している素材と、これまでの作業報酬を確認できます。"
        />
        <InventoryPanel />
        <RewardHistory />
      </div>
    </div>
  );
}
