import {CATEGORY_LIST, getCategoryMeta, type TaskCategory} from '../types/categories';

type Props = {
  selected: TaskCategory | 'all';
  onSelect: (c: TaskCategory | 'all') => void;
};

export function SoftCatRail({selected, onSelect}: Props) {
  return (
    <aside className="cat-rail">
      <div className="lab">Кат.</div>
      <button
        type="button"
        className={`cat-chip${selected === 'all' ? ' on' : ''}`}
        onClick={() => onSelect('all')}>
        Все
      </button>
      {CATEGORY_LIST.map(cat => {
        const meta = getCategoryMeta(cat);
        return (
          <button
            key={cat}
            type="button"
            className={`cat-frame${selected === cat ? ' on' : ''}`}
            title={meta.label}
            onClick={() => onSelect(cat)}>
            <img src={meta.icon} alt={meta.label} />
          </button>
        );
      })}
    </aside>
  );
}
