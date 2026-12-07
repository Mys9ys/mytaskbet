import {useEffect, useState, type FormEvent} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {SoftConfirm} from '../components/SoftConfirm';
import * as Tasks from '../services/tasks';
import {CATEGORY_LIST, getCategoryMeta} from '../types/categories';

export function EditPage() {
  const {id} = useParams();
  const nav = useNavigate();
  const taskId = Number(id);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('reading');
  const [recurring, setRecurring] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const list = await Tasks.listTasks('all');
        const t = list.find(x => x.id === taskId);
        if (!t) {
          setErr('Задача не найдена');
          return;
        }
        if (!t.can_edit) {
          setErr('Правка недоступна — уже после согласия на день');
          return;
        }
        setTitle(t.title);
        setCategory(String(t.category ?? 'reading'));
        setRecurring(Boolean(t.is_recurring));
      } catch {
        setErr('Не удалось загрузить');
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      await Tasks.softUpdate(taskId, {
        title: title.trim(),
        category,
        is_recurring: recurring,
      });
      setOk(true);
    } catch (ex: unknown) {
      const detail = (ex as {response?: {data?: {detail?: string}}})?.response?.data
        ?.detail;
      setErr(detail ? String(detail) : 'Сохранение не удалось');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <p className="hint">Загрузка…</p>;

  return (
    <form className="main-pane" style={{padding: 12}} onSubmit={e => void onSubmit(e)}>
      <input
        className="field"
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Заголовок"
      />
      <select
        className="field muted"
        value={category}
        onChange={e => setCategory(e.target.value)}>
        {CATEGORY_LIST.map(c => (
          <option key={c} value={c}>
            {getCategoryMeta(c).label}
          </option>
        ))}
      </select>
      <label className="repeat-box" style={{marginBottom: 12}}>
        <span>Повторять</span>
        <input
          type="checkbox"
          checked={recurring}
          onChange={e => setRecurring(e.target.checked)}
        />
      </label>
      {err ? <p className="err">{err}</p> : null}
      <button className="btn btn-primary" type="submit" disabled={busy || Boolean(err)}>
        Сохранить
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        style={{width: '100%', marginTop: 8}}
        onClick={() => nav(-1)}>
        Назад
      </button>
      <SoftConfirm
        open={ok}
        title="Сохранено"
        message="Изменения записаны."
        singleAction
        confirmLabel="Ок"
        onCancel={() => {
          setOk(false);
          nav('/');
        }}
        onConfirm={() => {
          setOk(false);
          nav('/');
        }}
      />
    </form>
  );
}
