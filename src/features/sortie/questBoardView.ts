import { parseDateKey, weekStartKey } from '../../domain/weekly';
import type { QuestBoardFilter } from '../../domain/questBoard';

/** クエストボードの表示状態。次のクエストからの移動でも共有する */
export interface QuestBoardView {
  filter: QuestBoardFilter;
  weekStart: string;
  showRecurring: boolean;
}

export function createQuestBoardView(todayKey: string): QuestBoardView {
  return {
    filter: { kind: 'day', dateKey: todayKey },
    weekStart: weekStartKey(parseDateKey(todayKey)),
    showRecurring: false,
  };
}
