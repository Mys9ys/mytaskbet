import api from './api';
import {TaskCategory} from '../types/categories';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type TaskPeriod = 'daily' | 'weekly' | 'monthly';
export type DisputeAction = 'success' | 'confirm_fail' | 'partial_80';
export type ConsentAction = 'accept' | 'decline';

export interface TaskTemplate {
  id: number;
  title: string;
  description?: string;
  category?: TaskCategory | string;
  average_bid: number;
  max_allowed_bid: number;
  usage_count: number;
  fund_balance: number;
  completion_count: number;
  created_at: string;
  updated_at?: string;
}

export interface UserTask {
  id: number;
  user_id: number;
  template_id?: number | null;
  title: string;
  description?: string;
  category?: TaskCategory | string;
  bid_amount: number;
  difficulty: Difficulty;
  period?: TaskPeriod;
  outcome?: string | null;
  is_completed: boolean;
  dispute_open?: boolean;
  completion_date?: string | null;
  streak_count: number;
  goal_value?: number | null;
  measure_unit?: string | null;
  actual_value?: number | null;
  is_recurring?: boolean;
  series_id?: string | null;
  series_active?: boolean;
  awaiting_consent?: boolean;
  period_date?: string | null;
  remind_at?: string | null;
  created_at: string;
  updated_at?: string | null;
  can_edit?: boolean;
  editable_until?: string | null;
  can_partial?: boolean;
}

export type TaskFilterStatus = 'all' | 'active' | 'completed' | 'upcoming';

export interface MorningBubble {
  task: UserTask;
  prompt: string;
  kind?: 'dispute' | 'consent' | string;
}

export interface MorningSummary {
  for_date: string;
  today: string;
  success_count: number;
  failed_count: number;
  auto_failed_count: number;
  partial_count?: number;
  bonuses_earned: number;
  stakes_lost: number;
  bubbles: MorningBubble[];
  consent_offers?: MorningBubble[];
  needs_attention: boolean;
}

export interface HistoryDayGroup {
  date: string;
  success: UserTask[];
  failed: UserTask[];
  partial: UserTask[];
  other: UserTask[];
}

export interface HistoryResponse {
  days: HistoryDayGroup[];
}

class TaskApi {
  async listMyTasks(params?: {
    status?: TaskFilterStatus;
    category?: TaskCategory | string;
  }): Promise<UserTask[]> {
    const resp = await api.get<UserTask[]>('/tasks/my-tasks', {params: params ?? {}});
    return resp.data;
  }

  async getMyTask(taskId: number): Promise<UserTask> {
    const resp = await api.get<UserTask>(`/tasks/my-tasks/${taskId}`);
    return resp.data;
  }

  async createMyTask(body: {
    title: string;
    description?: string;
    category?: TaskCategory | string;
    difficulty: Difficulty;
    period?: TaskPeriod;
    template_id?: number;
    goal_value?: number;
    measure_unit?: string;
    is_recurring?: boolean;
    remind_at?: string;
  }): Promise<UserTask> {
    const resp = await api.post<UserTask>('/tasks/my-tasks', body);
    return resp.data;
  }

  async copy(taskId: number): Promise<UserTask> {
    const resp = await api.post<UserTask>(`/tasks/my-tasks/${taskId}/copy`);
    return resp.data;
  }

  async softUpdate(
    taskId: number,
    body: {
      title?: string;
      description?: string;
      category?: string;
      goal_value?: number;
      measure_unit?: string;
      is_recurring?: boolean;
      remind_at?: string;
    },
  ): Promise<UserTask> {
    const resp = await api.patch<UserTask>(`/tasks/my-tasks/${taskId}`, body);
    return resp.data;
  }

  async complete(taskId: number): Promise<UserTask> {
    const resp = await api.put<UserTask>(`/tasks/my-tasks/${taskId}/complete`);
    return resp.data;
  }

  async partial(taskId: number): Promise<UserTask> {
    const resp = await api.put<UserTask>(`/tasks/my-tasks/${taskId}/partial`);
    return resp.data;
  }

  async fail(taskId: number): Promise<UserTask> {
    const resp = await api.put<UserTask>(`/tasks/my-tasks/${taskId}/fail`);
    return resp.data;
  }

  async dispute(taskId: number, action: DisputeAction): Promise<UserTask> {
    const resp = await api.post<UserTask>(`/tasks/my-tasks/${taskId}/dispute`, {action});
    return resp.data;
  }

  async consent(taskId: number, action: ConsentAction): Promise<UserTask> {
    const resp = await api.post<UserTask>(`/tasks/my-tasks/${taskId}/consent`, {action});
    return resp.data;
  }

  async getMorning(): Promise<MorningSummary> {
    const resp = await api.get<MorningSummary>('/tasks/morning');
    return resp.data;
  }

  async getHistory(): Promise<HistoryResponse> {
    const resp = await api.get<HistoryResponse>('/tasks/history');
    return resp.data;
  }

  async simulateMidnight(): Promise<{closed: number; message: string}> {
    const resp = await api.post<{closed: number; message: string}>(
      '/tasks/dev/simulate-midnight',
    );
    return resp.data;
  }
}

export default new TaskApi();
