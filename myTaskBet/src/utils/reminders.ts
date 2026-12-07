/** Local wall-clock HH:MM (device timezone). */
export function localHmNow(d = new Date()): string {
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function hmToMinutes(hm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * True from remind_at until end of local day.
 * Task stays in the list; UI highlights it — nothing is hidden.
 */
export function isRemindDue(
  remindAt: string | null | undefined,
  now = new Date(),
): boolean {
  if (!remindAt) return false;
  const target = hmToMinutes(remindAt);
  const cur = hmToMinutes(localHmNow(now));
  if (target == null || cur == null) return false;
  return cur >= target;
}

export function sortRemindDueFirst<T extends {remind_at?: string | null; is_completed?: boolean}>(
  tasks: T[],
  now = new Date(),
): T[] {
  return [...tasks].sort((a, b) => {
    const aDue = !a.is_completed && isRemindDue(a.remind_at, now) ? 0 : 1;
    const bDue = !b.is_completed && isRemindDue(b.remind_at, now) ? 0 : 1;
    return aDue - bDue;
  });
}
