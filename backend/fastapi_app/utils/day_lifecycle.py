"""Day rollover (MSK midnight), soft-edit window, 80%, recurring consent."""

from __future__ import annotations

import uuid
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from sqlalchemy.orm import Session

from fastapi_app.models.task import TaskTemplate, UserTask
from fastapi_app.models.user import User
from fastapi_app.utils.economy import (
    achievement_points_for_difficulty,
    bonus_for_stake,
    stake_for_difficulty,
)

try:
    from zoneinfo import ZoneInfo

    MSK = ZoneInfo("Europe/Moscow")
except Exception:
    MSK = timezone(timedelta(hours=3), name="MSK")

EDIT_WINDOW = timedelta(hours=2)
MEASURABLE_CATEGORIES = {"reading", "sports", "dev", "diet", "learning"}


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def to_aware_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def msk_date(dt: Optional[datetime] = None) -> date:
    if dt is None:
        return datetime.now(MSK).date()
    aware = to_aware_utc(dt)
    assert aware is not None
    return aware.astimezone(MSK).date()


def editable_until(created_at: Optional[datetime]) -> Optional[datetime]:
    created = to_aware_utc(created_at)
    if created is None:
        return None
    return created + EDIT_WINDOW


def can_edit_task(task: UserTask, at: Optional[datetime] = None) -> bool:
    """Soft-edit (title/goal/…) while the stake is live for today.

    Recurring offers often keep yesterday's `created_at` after consent, so a
    pure created_at+2h window hid the pencil on morning series. Open tasks for
    today's period_date stay editable until they close.
    """
    if task.is_completed or getattr(task, "awaiting_consent", False):
        return False
    moment = at or now_utc()
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    today = msk_date(moment)
    period = getattr(task, "period_date", None)
    if period is not None and period != today:
        return False
    return True


def is_measurable(task: UserTask) -> bool:
    if task.goal_value and float(task.goal_value) > 0:
        return True
    return (task.category or "") in MEASURABLE_CATEGORIES


def apply_fail(db: Session, user: User, task: UserTask, *, outcome: str = "failed") -> None:
    """Burn stake; no refund. outcome: failed | auto_failed."""
    stake = float(task.bid_amount or 0)
    task.is_completed = True
    task.outcome = outcome
    task.completion_date = now_utc().replace(tzinfo=None)
    task.dispute_open = outcome == "auto_failed"
    task.awaiting_consent = False
    if stake > 0:
        user.negative_points = (user.negative_points or 0) + stake
    user.streak_count = 0


def apply_success(db: Session, user: User, task: UserTask) -> None:
    stake = float(task.bid_amount or 0)
    bonus = bonus_for_stake(task.difficulty, stake) if stake > 0 else 0.0
    ap = achievement_points_for_difficulty(task.difficulty) if stake > 0 else 0

    task.is_completed = True
    task.outcome = "success"
    task.completion_date = now_utc().replace(tzinfo=None)
    task.dispute_open = False
    task.awaiting_consent = False
    task.streak_count = (task.streak_count or 0) + 1

    if stake > 0:
        user.points = (user.points or 0) + stake + bonus
        user.total_earned_points = (user.total_earned_points or 0) + bonus
        user.achievement_points = (user.achievement_points or 0) + ap
        user.streak_count = (user.streak_count or 0) + 1
        if user.streak_count > (user.max_streak or 0):
            user.max_streak = user.streak_count

        if task.template_id:
            template = db.query(TaskTemplate).filter(TaskTemplate.id == task.template_id).first()
            if template:
                template.fund_balance = (template.fund_balance or 0) + 1
                template.completion_count = (template.completion_count or 0) + 1


def apply_partial_80(db: Session, user: User, task: UserTask, *, actual_value: Optional[float] = None) -> None:
    """~80%: return 50% stake, burn 50%; no bonus / AP / fund+1."""
    if not is_measurable(task):
        raise ValueError("Task is not measurable")
    stake = float(task.bid_amount or 0)
    half = round(stake * 0.5, 2)

    task.is_completed = True
    task.outcome = "partial_80"
    task.completion_date = now_utc().replace(tzinfo=None)
    task.dispute_open = False
    task.awaiting_consent = False
    if actual_value is not None:
        task.actual_value = actual_value

    if stake > 0:
        user.points = (user.points or 0) + half
        user.negative_points = (user.negative_points or 0) + half
    user.streak_count = 0


def reverse_auto_fail_burn(user: User, task: UserTask) -> None:
    stake = float(task.bid_amount or 0)
    if stake > 0:
        user.negative_points = max(0.0, (user.negative_points or 0) - stake)
    task.is_completed = False
    task.outcome = None
    task.completion_date = None
    task.dispute_open = False


def reverse_auto_fail_then_success(db: Session, user: User, task: UserTask) -> None:
    if task.outcome != "auto_failed":
        raise ValueError("Task is not auto_failed")
    reverse_auto_fail_burn(user, task)
    apply_success(db, user, task)


def reverse_auto_fail_then_partial(db: Session, user: User, task: UserTask) -> None:
    if task.outcome != "auto_failed":
        raise ValueError("Task is not auto_failed")
    reverse_auto_fail_burn(user, task)
    apply_partial_80(db, user, task)


def confirm_auto_fail(task: UserTask) -> None:
    task.dispute_open = False
    task.outcome = "failed"


def auto_fail_stale_daily_tasks(
    db: Session,
    user: User,
    *,
    today: Optional[date] = None,
) -> int:
    """
    Reserved daily tasks still open after their period/creation MSK day → auto_failed.
    Skips awaiting_consent (no stake yet).
    """
    day = today or msk_date()
    open_daily = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.is_completed == False,  # noqa: E712
            UserTask.period == "daily",
            UserTask.awaiting_consent == False,  # noqa: E712
        )
        .all()
    )
    closed = 0
    for task in open_daily:
        tick_day = task.period_date or msk_date(task.created_at)
        if tick_day < day:
            apply_fail(db, user, task, outcome="auto_failed")
            closed += 1
    if closed:
        db.commit()
    return closed


def morning_window_date(today: Optional[date] = None) -> date:
    day = today or msk_date()
    return day - timedelta(days=1)


def _clone_series_fields(src: UserTask) -> dict:
    return {
        "user_id": src.user_id,
        "template_id": src.template_id,
        "title": src.title,
        "description": src.description,
        "category": src.category,
        "difficulty": src.difficulty,
        "period": src.period or "daily",
        "goal_value": src.goal_value,
        "measure_unit": src.measure_unit,
        "remind_at": getattr(src, "remind_at", None),
        "is_recurring": True,
        "series_id": src.series_id,
        "series_active": True,
    }


def queue_next_consent_tick(db: Session, closed: UserTask, *, for_date: date) -> Optional[UserTask]:
    """After closing a recurring daily tick, queue next day awaiting consent (no stake)."""
    if not getattr(closed, "is_recurring", False):
        return None
    if not getattr(closed, "series_active", True):
        return None
    if not closed.series_id:
        return None
    exists = (
        db.query(UserTask)
        .filter(
            UserTask.series_id == closed.series_id,
            UserTask.period_date == for_date,
        )
        .first()
    )
    if exists:
        return None

    nxt = UserTask(
        **_clone_series_fields(closed),
        bid_amount=0.0,
        is_completed=False,
        dispute_open=False,
        awaiting_consent=True,
        period_date=for_date,
        streak_count=0,
    )
    db.add(nxt)
    return nxt


def after_tick_closed(db: Session, task: UserTask) -> None:
    """Queue next consent offer if series still active (daily +1d, weekly +7d)."""
    if not getattr(task, "is_recurring", False) or not getattr(task, "series_active", True):
        return
    tick_day = task.period_date or msk_date(task.completion_date or task.created_at)
    period = task.period or "daily"
    if period == "daily":
        delta = timedelta(days=1)
    elif period == "weekly":
        delta = timedelta(days=7)
    elif period == "monthly":
        delta = timedelta(days=30)
    else:
        return
    queue_next_consent_tick(db, task, for_date=tick_day + delta)


def sync_recurring_offers(db: Session, user: User, *, today: Optional[date] = None) -> None:
    """
    Maintain thin recurring rules:
    - pending consent older than yesterday → collapse to one missed offer, stop further auto
    - if last closed recurring has no offer for next day yet, queue it (catch-up)
    """
    day = today or msk_date()
    yesterday = day - timedelta(days=1)

    pending = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.awaiting_consent == True,  # noqa: E712
            UserTask.is_completed == False,  # noqa: E712
        )
        .all()
    )

    by_series: dict[str, list[UserTask]] = {}
    for t in pending:
        if t.series_id:
            by_series.setdefault(t.series_id, []).append(t)

    for series_id, ticks in by_series.items():
        ticks.sort(key=lambda x: x.period_date or date.min)
        stale = [t for t in ticks if t.period_date and t.period_date < yesterday]
        keep_yesterday = [t for t in ticks if t.period_date == yesterday]
        keep_today = [t for t in ticks if t.period_date == day]

        if stale:
            # Two+ days late: keep only one missed (yesterday slot), drop extras, stop series auto
            for t in stale:
                t.is_completed = True
                t.outcome = "cancelled"
                t.awaiting_consent = False
                t.completion_date = now_utc().replace(tzinfo=None)
            if not keep_yesterday:
                donor = stale[-1]
                donor.is_completed = False
                donor.outcome = None
                donor.completion_date = None
                donor.awaiting_consent = True
                donor.period_date = yesterday
                donor.series_active = False
            else:
                for t in keep_yesterday:
                    t.series_active = False
            # mark series inactive on all siblings
            db.query(UserTask).filter(UserTask.series_id == series_id).update(
                {"series_active": False}, synchronize_session=False
            )
            if keep_yesterday:
                for t in keep_yesterday:
                    t.series_active = False
                    t.awaiting_consent = True
            continue

        # exactly one day late or today — fine
        _ = keep_today

    # Ensure closed recurring from yesterday/today queued next offer if still active
    recent_closed = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.is_recurring == True,  # noqa: E712
            UserTask.series_active == True,  # noqa: E712
            UserTask.is_completed == True,  # noqa: E712
            UserTask.series_id.isnot(None),
        )
        .order_by(UserTask.completion_date.desc())
        .limit(40)
        .all()
    )
    seen_series = set()
    for t in recent_closed:
        if not t.series_id or t.series_id in seen_series:
            continue
        seen_series.add(t.series_id)
        tick_day = t.period_date or msk_date(t.completion_date or t.created_at)
        next_day = tick_day + timedelta(days=1)
        if next_day > day:
            continue
        # if next_day < yesterday, sync_recurring above will collapse
        has_open = (
            db.query(UserTask)
            .filter(
                UserTask.series_id == t.series_id,
                UserTask.is_completed == False,  # noqa: E712
            )
            .first()
        )
        if not has_open:
            offer_day = next_day if next_day >= yesterday else yesterday
            offer = queue_next_consent_tick(db, t, for_date=offer_day)
            if offer and offer_day < day:
                # missed — series pause after this one resolve
                offer.series_active = False
                db.query(UserTask).filter(UserTask.series_id == t.series_id).update(
                    {"series_active": False}, synchronize_session=False
                )
                offer.series_active = False

    db.commit()


def consent_activate(db: Session, user: User, task: UserTask) -> None:
    """User accepts today's (or missed) recurring tick → reserve stake."""
    if not task.awaiting_consent or task.is_completed:
        raise ValueError("Task is not awaiting consent")
    stake = stake_for_difficulty(task.difficulty or "easy")
    if (user.points or 0) < stake:
        raise ValueError(f"Insufficient balance. Need {stake}, have {user.points}")
    user.points = (user.points or 0) - stake
    task.bid_amount = stake
    task.awaiting_consent = False
    if task.period_date is None:
        task.period_date = msk_date()
    # Soft-edit clock starts when stake is taken, not when the offer was queued
    task.created_at = now_utc().replace(tzinfo=None)


def decline_series(db: Session, task: UserTask) -> None:
    """User rejects pending tick → cancel offer and stop series."""
    task.is_completed = True
    task.outcome = "cancelled"
    task.awaiting_consent = False
    task.series_active = False
    task.completion_date = now_utc().replace(tzinfo=None)
    if task.series_id:
        db.query(UserTask).filter(UserTask.series_id == task.series_id).update(
            {"series_active": False}, synchronize_session=False
        )


def new_series_id() -> str:
    return uuid.uuid4().hex[:16]


def parse_goal_from_description(description: Optional[str]) -> tuple[Optional[float], Optional[str]]:
    """Best-effort: '20 стр. в день' / '30 мин. за период'."""
    if not description:
        return None, None
    import re

    m = re.match(r"^\s*(\d+(?:[.,]\d+)?)\s*(\S+)", description.strip())
    if not m:
        return None, None
    raw = m.group(1).replace(",", ".")
    try:
        val = float(raw)
    except ValueError:
        return None, None
    unit = m.group(2).rstrip(".")
    return val, unit
