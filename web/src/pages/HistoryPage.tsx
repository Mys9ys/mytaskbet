import {useEffect, useState} from 'react';
import {SoftCatRail} from '../components/SoftCatRail';
import * as Tasks from '../services/tasks';
import type {HistoryResponse, UserTask} from '../services/tasks';
import type {TaskCategory} from '../types/categories';
import {getCategoryMeta} from '../types/categories';

function Row({task, tone}: {task: UserTask; tone: string}) {
  const meta = getCategoryMeta(task.category ?? '');
  return (
    <div className="card" style={{borderLeft: `4px solid ${tone}`}}>
      <p className="task-title">{task.title}</p>
      <p className="task-meta">
        {meta.label} · ставка {task.bid_amount}
      </p>
    </div>
  );
}

export function HistoryPage() {
  const [cat, setCat] = useState<TaskCategory | 'all'>('all');
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setData(await Tasks.getHistory());
      } catch {
        setErr('История недоступна');
      }
    })();
  }, []);

  const match = (t: UserTask) => cat === 'all' || t.category === cat;

  return (
    <div className="split">
      <SoftCatRail selected={cat} onSelect={setCat} />
      <div className="main-pane">
        {err ? <p className="err">{err}</p> : null}
        {!data ? <p className="hint">Загрузка…</p> : null}
        {data?.days.map(day => {
          const success = day.success.filter(match);
          const failed = day.failed.filter(match);
          const partial = day.partial.filter(match);
          if (!success.length && !failed.length && !partial.length) return null;
          return (
            <section key={day.date} style={{marginBottom: 14}}>
              <p className="task-title" style={{marginBottom: 6}}>
                {day.date}
              </p>
              {success.map(t => (
                <Row key={t.id} task={t} tone="#16a34a" />
              ))}
              {partial.map(t => (
                <Row key={`p-${t.id}`} task={t} tone="#f59e0b" />
              ))}
              {failed.map(t => (
                <Row key={`f-${t.id}`} task={t} tone="#dc2626" />
              ))}
            </section>
          );
        })}
        {data && !data.days.length ? <p className="hint">Пока пусто</p> : null}
      </div>
    </div>
  );
}
