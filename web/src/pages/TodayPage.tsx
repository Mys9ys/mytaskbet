import {useCallback, useEffect, useMemo, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {SoftCatRail} from '../components/SoftCatRail';
import {SoftConfirm} from '../components/SoftConfirm';
import {TaskCard} from '../components/TaskCard';
import {useAuth} from '../context/AuthContext';
import * as Tasks from '../services/tasks';
import type {UserTask} from '../services/tasks';
import type {TaskCategory} from '../types/categories';

type ConfirmState =
  | {kind: 'complete' | 'fail'; task: UserTask}
  | {kind: 'notice'; title: string; message: string}
  | null;

export function TodayPage() {
  const {refreshUser, user} = useAuth();
  const nav = useNavigate();
  const [cat, setCat] = useState<TaskCategory | 'all'>('all');
  const [tasks, setTasks] = useState<UserTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [morning, setMorning] = useState<Tasks.MorningSummary | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, m] = await Promise.all([Tasks.listTasks('active'), Tasks.getMorning()]);
      setTasks(list);
      setMorning(m.needs_attention ? m : null);
      setErr(null);
    } catch {
      setErr('Не удалось загрузить задачи');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () => (cat === 'all' ? tasks : tasks.filter(t => t.category === cat)),
    [tasks, cat],
  );

  const slots = user?.task_slots ?? 3;
  const full = filtered.length >= slots;

  const runOutcome = async (kind: 'complete' | 'fail', task: UserTask) => {
    setConfirm(null);
    try {
      if (kind === 'complete') await Tasks.completeTask(task.id);
      else await Tasks.failTask(task.id);
      await refreshUser();
      await load();
      setConfirm({
        kind: 'notice',
        title: kind === 'complete' ? 'Засчитано' : 'Провал',
        message: task.title,
      });
    } catch (e: unknown) {
      const detail = (e as {response?: {data?: {detail?: string}}})?.response?.data?.detail;
      setConfirm({
        kind: 'notice',
        title: 'Ошибка',
        message: detail ? String(detail) : 'Не удалось обновить задачу',
      });
    }
  };

  const onCopy = async (task: UserTask) => {
    try {
      await Tasks.copyTask(task.id);
      await load();
      setConfirm({kind: 'notice', title: 'Скопировано', message: task.title});
    } catch (e: unknown) {
      const detail = (e as {response?: {data?: {detail?: string}}})?.response?.data?.detail;
      setConfirm({
        kind: 'notice',
        title: 'Ошибка',
        message: detail ? String(detail) : 'Копия не удалась',
      });
    }
  };

  return (
    <div className="split">
      <SoftCatRail selected={cat} onSelect={setCat} />
      <div className="main-pane">
        {full ? (
          <div className="banner full" onClick={() => nav('/profile')}>
            <span>Слоты заполнены ({filtered.length}/{slots})</span>
            <span>→ профиль</span>
          </div>
        ) : (
          <div className="banner" onClick={() => nav('/create')}>
            <span>
              Активных: {filtered.length}/{slots}
            </span>
            <span>+ задача</span>
          </div>
        )}
        {morning ? (
          <div className="card">
            <p className="task-title">Утро · {morning.for_date}</p>
            <p className="task-meta">
              Успех {morning.success_count} · провал {morning.failed_count}
              {morning.auto_failed_count
                ? ` (авто ${morning.auto_failed_count})`
                : ''}
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              style={{marginTop: 8, width: '100%'}}
              onClick={() => setMorning(null)}>
              Понятно
            </button>
          </div>
        ) : null}
        {loading ? <p className="hint">Загрузка…</p> : null}
        {err ? <p className="err">{err}</p> : null}
        {!loading && !filtered.length ? (
          <p className="hint">Нет активных задач. Создай первую.</p>
        ) : null}
        {filtered.map(t => (
          <TaskCard
            key={t.id}
            task={t}
            onComplete={task => setConfirm({kind: 'complete', task})}
            onFail={task => setConfirm({kind: 'fail', task})}
            onCopy={task => void onCopy(task)}
            onEdit={task => nav(`/edit/${task.id}`)}
          />
        ))}
      </div>

      {confirm && confirm.kind !== 'notice' ? (
        <SoftConfirm
          open
          title={confirm.kind === 'complete' ? 'Отметить выполненной?' : 'Засчитать провал?'}
          message={confirm.task.title}
          tone={confirm.kind === 'fail' ? 'danger' : 'ok'}
          confirmLabel={confirm.kind === 'complete' ? 'Готово' : 'Провал'}
          onCancel={() => setConfirm(null)}
          onConfirm={() => void runOutcome(confirm.kind, confirm.task)}
        />
      ) : null}
      {confirm && confirm.kind === 'notice' ? (
        <SoftConfirm
          open
          title={confirm.title}
          message={confirm.message}
          singleAction
          confirmLabel="Ок"
          onCancel={() => setConfirm(null)}
          onConfirm={() => setConfirm(null)}
        />
      ) : null}
    </div>
  );
}
