import { useState } from 'react';
import { toDateKey } from '../../domain/weekly';
import { HomeHero } from '../home/HomeHero';
import { ActiveSortie } from './ActiveSortie';
import { InterruptedQuestList } from './InterruptedQuestList';
import { QuestBoard } from './QuestBoard';
import { QuestCreateModal } from './QuestCreateModal';
import { StopwatchStartModal } from './StopwatchStartModal';
import { createQuestBoardView, type QuestBoardView } from './questBoardView';
import { SortieResult } from './SortieResult';
import { useAppStore } from '../../stores/appStore';
import { ScreenHeader } from '../../components/ui/ScreenHeader';

function StreakPill({ streak }: { streak: number }) {
  return (
    <span className="home-streak" aria-label={`連続 ${streak}週`}>
      <span className="home-streak__icon" aria-hidden="true">
        ✦
      </span>
      <span className="home-streak__value">{streak}週連続</span>
    </span>
  );
}

/** 出撃（クエスト選択・作業中・完了リザルトを明確に分ける） */
export function SortiePage() {
  const activeSession = useAppStore((s) => s.activeSession);
  const currentStreak = useAppStore((s) => s.weeklyProgress.currentStreak);
  const [lastRewardId, setLastRewardId] = useState<string | null>(null);
  const [boardView, setBoardView] = useState<QuestBoardView>(() =>
    createQuestBoardView(toDateKey(new Date())),
  );
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createInitialDate, setCreateInitialDate] = useState<string | undefined>(undefined);
  const [stopwatchOpen, setStopwatchOpen] = useState(false);

  const openCreateModal = (initialDate?: string) => {
    setCreateInitialDate(initialDate);
    setCreateModalOpen(true);
  };

  return (
    <div className="game-screen">
      <div className="game-container">
        <ScreenHeader
          title="ホーム"
          subtitle="今日やることを選び、作業した時間をそのまま冒険に変えましょう。"
          right={<StreakPill streak={currentStreak} />}
        />

        <HomeHero
          onAddQuest={() => openCreateModal(toDateKey(new Date()))}
          onStartStopwatch={() => setStopwatchOpen(true)}
        />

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
            <QuestBoard
              view={boardView}
              onChangeView={setBoardView}
              onCreateQuest={openCreateModal}
              onStartStopwatch={() => setStopwatchOpen(true)}
            />
          </>
        )}
      </div>

      <QuestCreateModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        initialDate={createInitialDate}
      />
      <StopwatchStartModal open={stopwatchOpen} onClose={() => setStopwatchOpen(false)} />
    </div>
  );
}
