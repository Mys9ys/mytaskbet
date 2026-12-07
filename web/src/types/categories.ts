export const CATEGORY_LIST = ['reading', 'sports', 'dev', 'diet', 'learning'] as const;
export type TaskCategory = (typeof CATEGORY_LIST)[number];

export type CategoryMeta = {
  label: string;
  color: string;
  soft: string;
  emoji: string;
  icon: string;
};

export const CATEGORY_META: Record<TaskCategory, CategoryMeta> = {
  reading: {
    label: 'Чтение',
    color: '#8b5e34',
    soft: '#f4ecd8',
    emoji: '📖',
    icon: '/icons/icon-cat-reading.jpg',
  },
  sports: {
    label: 'Физкультура',
    color: '#ea580c',
    soft: '#fff7ed',
    emoji: '🏃',
    icon: '/icons/icon-cat-sports.jpg',
  },
  dev: {
    label: 'Разработка',
    color: '#2563eb',
    soft: '#eff6ff',
    emoji: '💻',
    icon: '/icons/icon-cat-dev.jpg',
  },
  diet: {
    label: 'Диета',
    color: '#16a34a',
    soft: '#f0fdf4',
    emoji: '🥗',
    icon: '/icons/icon-cat-diet.jpg',
  },
  learning: {
    label: 'Обучение',
    color: '#7c3aed',
    soft: '#f5f3ff',
    emoji: '🎓',
    icon: '/icons/icon-cat-learning.jpg',
  },
};

export function getCategoryMeta(cat: TaskCategory | string): CategoryMeta {
  return (
    (CATEGORY_META as Record<string, CategoryMeta>)[cat] ?? {
      label: String(cat),
      color: '#6c757d',
      soft: '#f1f5f9',
      emoji: '•',
      icon: '/icons/icon-nav-home.jpg',
    }
  );
}

export function isTaskCategory(v: unknown): v is TaskCategory {
  return typeof v === 'string' && (CATEGORY_LIST as readonly string[]).includes(v);
}
