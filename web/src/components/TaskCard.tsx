import {getCategoryMeta} from '../types/categories';
import {difficultyDisplay} from '../constants/difficulty';
import {periodLabel} from '../constants/period';
import type {UserTask} from '../services/tasks';

type Props = {
  task: UserTask;
  onComplete?: (t: UserTask) => void;
  onFail?: (t: UserTask) => void;
  onCopy?: (t: UserTask) => void;
  onEdit?: (t: UserTask) => void;
  showOutcomes?: boolean;
};

export function TaskCard({
  task,
  onComplete,
  onFail,
  onCopy,
  onEdit,
  showOutcomes = true,
}: Props) {
  const meta = getCategoryMeta(task.category ?? '');
  const canEdit = Boolean(task.can_edit);
  const outcomes = showOutcomes && !canEdit;

  return (
    <article className="card">
      <div className="task-top">
        <div className="task-cat">
          <img src={meta.icon} alt={meta.label} />
        </div>
        <div style={{flex: 1, minWidth: 0}}>
          <p className="task-title">{task.title}</p>
          <p className="task-meta">
            {meta.label} · {difficultyDisplay(task.difficulty)} · {periodLabel(task.period)} · ставка{' '}
            {task.bid_amount}
          </p>
          {task.goal_value != null ? (
            <p className="task-meta">
              Цель: {task.goal_value}
              {task.measure_unit ? ` ${task.measure_unit}` : ''}
            </p>
          ) : null}
        </div>
      </div>
      <div className="actions">
        {onCopy ? (
          <button type="button" className="act copy" title="Копия" onClick={() => onCopy(task)}>
            <img src="/icons/icon-act-copy.jpg" alt="" />
          </button>
        ) : null}
        {canEdit && onEdit ? (
          <button type="button" className="act" title="Правка" onClick={() => onEdit(task)}>
            <img src="/icons/icon-act-edit.jpg" alt="" />
          </button>
        ) : null}
        {outcomes && onComplete ? (
          <button
            type="button"
            className="act check"
            title="Готово"
            onClick={() => onComplete(task)}>
            <img src="/icons/icon-act-check.jpg" alt="" />
          </button>
        ) : null}
        {outcomes && onFail ? (
          <button type="button" className="act fail" title="Провал" onClick={() => onFail(task)}>
            <img src="/icons/icon-act-fail.jpg" alt="" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
