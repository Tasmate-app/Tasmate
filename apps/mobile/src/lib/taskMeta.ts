import type { Task, TaskStatus } from '@tasmate/types';
import { taskScheduledDateKey } from '@tasmate/core';
import { colors } from '../theme/tokens';

export const CATEGORY_OPTIONS = ['勉強', '作業', '運動', '家事', 'その他'] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  勉強: '#0891b2',
  作業: '#4f46e5',
  運動: '#0f9f6e',
  家事: '#f59e0b',
  その他: '#8b5cf6',
};

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? colors.textSubtle;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  planned: '予定',
  active: '進行中',
  interrupted: '中断中',
  completed: '完了',
  cancelled: '取消',
  failed: '失敗',
};

export function taskTimeLabel(task: Task): string {
  if (task.startTime === undefined) {
    return '時間未設定';
  }
  if (task.endTime === undefined) {
    return `${task.startTime}〜`;
  }
  return `${task.startTime} - ${task.endTime}`;
}

export function taskScheduleLabel(task: Task): string {
  const dateKey = taskScheduledDateKey(task);
  return dateKey === undefined ? '日付未設定' : dateKey.replaceAll('-', '/');
}
