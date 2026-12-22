import { useState } from 'react';
import { toDateKey } from '../../domain/weekly';
import { HomeOverview } from '../home/HomeOverview';
import { ActiveSortie } from './ActiveSortie';
import { InterruptedQuestList } from './InterruptedQuestList';
import { QuestBoard } from './QuestBoard';
import { createQuestBoardView, type QuestBoardView } from './questBoardView';
import { SortieResult } from './SortieResult';
import { useAppStore } from '../../stores/appStore';

/** 出撃（クエスト選択・作業中・完了リザルトを明確に分ける） */
export function SortiePage() {
  const activeSession = useAppStore((s) => s.activeSession);
  const [lastRewardId, setLastRewardId] = useState<string | null>(null);
  const [boardView, setBoardView] = useState<QuestBoardView>(() =>
    createQuestBoardView(toDateKey(new Date())),
  );

  return (
    <div className="game-screen">
      <div className="game-container">
        <header className="game-screen__head">
          <div>
            <h1 className="game-screen__title">ホーム</h1>
            <p className="game-screen__lead">
              今日やることを選び、作業した時間をそのまま冒険に変えましょう。
            </p>
          </div>
        </header>

        {activeSession !== null ? (
          <>
            <ActiveSortie onFinished={setLastRewardId} />
            <InterruptedQuestList />
          </>
        ) : (
          <>
            {lastRewardId !== null && (
              <SortieResult rewardId={lastRewardId} onClose={() => setLastRewardId(null)} />
            )}
            <InterruptedQuestList />
            <QuestBoard view={boardView} onChangeView={setBoardView} />
          </>
        )}

        <HomeOverview />
      </div>
    </div>
  );
}
