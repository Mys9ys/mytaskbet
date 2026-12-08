import {useMemo, useState, type FormEvent} from 'react';
import {useNavigate} from 'react-router-dom';
import {SoftCatRail} from '../components/SoftCatRail';
import {SoftConfirm} from '../components/SoftConfirm';
import {DIFFICULTY_OPTIONS, STAKE_BY_DIFFICULTY} from '../constants/difficulty';
import {PERIOD_LIST, PERIOD_SHORT_LABELS} from '../constants/period';
import {useAuth} from '../context/AuthContext';
import * as Tasks from '../services/tasks';
import type {Difficulty, TaskPeriod} from '../services/tasks';
import {CATEGORY_LIST, getCategoryMeta, type TaskCategory} from '../types/categories';

export function CreatePage() {
  const {refreshUser} = useAuth();
  const nav = useNavigate();
  const [cat, setCat] = useState<TaskCategory | 'all'>('reading');
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [period, setPeriod] = useState<TaskPeriod>('daily');
  const [goal, setGoal] = useState('');
  const [unit, setUnit] = useState('');
  const [recurring, setRecurring] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const category = cat === 'all' ? 'reading' : cat;
  const stake = STAKE_BY_DIFFICULTY[difficulty];
  const meta = useMemo(() => getCategoryMeta(category), [category]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErr('Нужен заголовок');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const goalValue = goal.trim() ? Number(goal) : undefined;
      await Tasks.createTask({
        title: title.trim(),
        category,
        difficulty,
        period,
        is_recurring: recurring,
        goal_value: Number.isFinite(goalValue) ? goalValue : undefined,
        measure_unit: unit.trim() || undefined,
      });
      await refreshUser();
      setOk(true);
    } catch (ex: unknown) {
      const ax = ex as {
        response?: {status?: number; data?: {detail?: string | {msg?: string}[]}};
      };
      const raw = ax.response?.data?.detail;
      const detail =
        typeof raw === 'string'
          ? raw
          : Array.isArray(raw)
            ? raw.map(x => x.msg || JSON.stringify(x)).join('; ')
            : null;
      const code = ax.response?.status;
      setErr(
        detail
          ? String(detail)
          : code
            ? `Не удалось создать (${code})`
            : 'Не удалось создать',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="split">
      <SoftCatRail
        selected={category}
        onSelect={c => setCat(c === 'all' ? 'reading' : c)}
      />
      <form className="main-pane" onSubmit={e => void onSubmit(e)}>
        <p className="task-meta" style={{marginBottom: 8}}>
          Категория: <strong>{meta.label}</strong> · ставка {stake}
        </p>
        <input
          className="field"
          placeholder="Что сделаешь?"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={120}
        />
        <div className="dial-card">
          <div className="dial-grid">
            <div className="dial">
              <label>Сложность</label>
              <select
                value={difficulty}
                onChange={e => setDifficulty(e.target.value as Difficulty)}>
                {DIFFICULTY_OPTIONS.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="dial">
              <label>Период</label>
              <select value={period} onChange={e => setPeriod(e.target.value as TaskPeriod)}>
                {PERIOD_LIST.map(p => (
                  <option key={p} value={p}>
                    {PERIOD_SHORT_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
            <div className="dial">
              <label>Категория</label>
              <select
                value={category}
                onChange={e => setCat(e.target.value as TaskCategory)}>
                {CATEGORY_LIST.map(c => (
                  <option key={c} value={c}>
                    {getCategoryMeta(c).label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="dial-card">
          <div className="dial-grid" style={{gridTemplateColumns: '1fr 1fr'}}>
            <div className="dial">
              <label>Цель (число)</label>
              <input
                inputMode="numeric"
                value={goal}
                onChange={e => setGoal(e.target.value)}
                placeholder="—"
              />
            </div>
            <div className="dial">
              <label>Ед.</label>
              <input value={unit} onChange={e => setUnit(e.target.value)} placeholder="стр." />
            </div>
          </div>
        </div>
        <div className="create-row">
          <label className="repeat-box">
            <span>Повторять</span>
            <input
              type="checkbox"
              checked={recurring}
              onChange={e => setRecurring(e.target.checked)}
            />
          </label>
          <button className="check-cta" type="submit" disabled={busy} title="Создать">
            <img src="/icons/icon-act-check.jpg" alt="Создать" />
          </button>
        </div>
        {err ? <p className="err">{err}</p> : null}
      </form>
      <SoftConfirm
        open={ok}
        title="Создано"
        message="Задача добавлена в «Сегодня»."
        singleAction
        confirmLabel="К списку"
        onCancel={() => {
          setOk(false);
          nav('/');
        }}
        onConfirm={() => {
          setOk(false);
          nav('/');
        }}
      />
    </div>
  );
}
