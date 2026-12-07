import api from './api';
import type {TaskCategory} from '../types/categories';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type TaskPeriod = 'daily' | 'weekly' | 'monthly';

export type UserTask = {
  id: number;
  title: string;
  description?: string;
  category?: TaskCategory | string;
  bid_amount: number;
  difficulty: Difficulty;
  period?: TaskPeriod;
  outcome?: string | null;
  is_completed: boolean;
  goal_value?: number | null;
  measure_unit?: string | null;
  is_recurring?: boolean;
  awaiting_consent?: boolean;
  period_date?: string | null;
  remind_at?: string | null;
  can_edit?: boolean;
  can_partial?: boolean;
  created_at: string;
};

export type HistoryResponse = {
  days: {
    date: string;
    success: UserTask[];
    failed: UserTask[];
    partial: UserTask[];
    other: UserTask[];
  }[];
};

export type MorningSummary = {
  for_date: string;
  today: string;
  success_count: number;
  failed_count: number;
  auto_failed_count: number;
  partial_count?: number;
  bubbles: {task: UserTask; prompt: string}[];
  consent_offers?: {task: UserTask; prompt: string}[];
  needs_attention: boolean;
};

export async function listTasks(status: 'active' | 'upcoming' | 'all' = 'active') {
  const {data} = await api.get<UserTask[]>('/tasks/my-tasks', {params: {status}});
  return data;
}

export async function createTask(body: {
  title: string;
  description?: string;
  category?: string;
  difficulty: Difficulty;
  period?: TaskPeriod;
  goal_value?: number;
  measure_unit?: string;
  is_recurring?: boolean;
  remind_at?: string;
}) {
  const {data} = await api.post<UserTask>('/tasks/my-tasks', body);
  return data;
}

export async function softUpdate(
  id: number,
  body: Partial<{
    title: string;
    description: string;
    category: string;
    is_recurring: boolean;
    remind_at: string;
  }>,
) {
  const {data} = await api.patch<UserTask>(`/tasks/my-tasks/${id}`, body);
  return data;
}

export async function copyTask(id: number) {
  const {data} = await api.post<UserTask>(`/tasks/my-tasks/${id}/copy`);
  return data;
}

export async function completeTask(id: number) {
  const {data} = await api.put<UserTask>(`/tasks/my-tasks/${id}/complete`);
  return data;
}

export async function failTask(id: number) {
  const {data} = await api.put<UserTask>(`/tasks/my-tasks/${id}/fail`);
  return data;
}

export async function partialTask(id: number) {
  const {data} = await api.put<UserTask>(`/tasks/my-tasks/${id}/partial`);
  return data;
}

export async function getHistory() {
  const {data} = await api.get<HistoryResponse>('/tasks/history');
  return data;
}

export async function getMorning() {
  const {data} = await api.get<MorningSummary>('/tasks/morning');
  return data;
}
