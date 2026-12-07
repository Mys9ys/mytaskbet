import TaskApi, {
  UserTask,
  TaskTemplate,
  TaskFilterStatus,
  Difficulty,
  DisputeAction,
  ConsentAction,
  MorningSummary,
  HistoryResponse,
} from '../services/TaskApi';
import {TaskCategory} from '../types/categories';
import {TaskPeriod} from '../constants/period';

export type Task = UserTask;
export type {
  TaskTemplate,
  TaskFilterStatus,
  TaskCategory,
  Difficulty,
  MorningSummary,
  HistoryResponse,
};

export type CreateTaskInput = {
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
};

export type SoftUpdateInput = {
  title?: string;
  description?: string;
  category?: string;
  goal_value?: number;
  measure_unit?: string;
  is_recurring?: boolean;
  remind_at?: string;
};

class TaskService {
  async getAll(status: TaskFilterStatus = 'active'): Promise<Task[]> {
    return TaskApi.listMyTasks({status});
  }

  async getById(id: number | string): Promise<Task | null> {
    if (id === 'new') return null;
    const num = typeof id === 'string' ? parseInt(id, 10) : id;
    if (Number.isNaN(num)) return null;
    return TaskApi.getMyTask(num);
  }

  async create(data: CreateTaskInput): Promise<Task> {
    return TaskApi.createMyTask(data);
  }

  async copy(taskId: number): Promise<Task> {
    return TaskApi.copy(taskId);
  }

  async softUpdate(taskId: number, data: SoftUpdateInput): Promise<Task> {
    return TaskApi.softUpdate(taskId, data);
  }

  async complete(taskId: number): Promise<Task> {
    return TaskApi.complete(taskId);
  }

  async partial(taskId: number): Promise<Task> {
    return TaskApi.partial(taskId);
  }

  async fail(taskId: number): Promise<Task> {
    return TaskApi.fail(taskId);
  }

  async dispute(taskId: number, action: DisputeAction): Promise<Task> {
    return TaskApi.dispute(taskId, action);
  }

  async consent(taskId: number, action: ConsentAction): Promise<Task> {
    return TaskApi.consent(taskId, action);
  }

  async getMorning(): Promise<MorningSummary> {
    return TaskApi.getMorning();
  }

  async getHistory(): Promise<HistoryResponse> {
    return TaskApi.getHistory();
  }

  async simulateMidnight() {
    return TaskApi.simulateMidnight();
  }
}

export default new TaskService();
