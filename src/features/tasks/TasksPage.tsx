import { InterruptedQuestList } from '../sortie/InterruptedQuestList';
import { TaskForm } from './TaskForm';
import { TaskList } from './TaskList';
import { TimerPanel } from './TimerPanel';

/** 出撃／タスク管理画面 */
export function TasksPage() {
  return (
    <div>
      <div className="page-grid page-grid--two">
        <div className="page-grid">
          <TimerPanel />
          <InterruptedQuestList />
          <TaskForm />
        </div>
        <div className="page-grid">
          <TaskList />
        </div>
      </div>
    </div>
  );
}
