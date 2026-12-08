from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import List, Optional
import os
import re

from fastapi_app.models.task import TaskTemplate, UserTask
from fastapi_app.models.user import User
from fastapi_app.schemas.task import (
    TaskTemplateCreate,
    TaskTemplateResponse,
    UserTaskCreate,
    UserTaskResponse,
    UserTaskSoftUpdate,
    DisputeBody,
    ConsentBody,
    MorningSummaryResponse,
    MorningBubble,
    HistoryResponse,
    HistoryDayGroup,
)
from fastapi_app.database.database import get_db
from fastapi_app.utils.security import get_current_user
from fastapi_app.utils.economy import stake_for_difficulty, bonus_for_stake
from fastapi_app.utils.day_lifecycle import (
    after_tick_closed,
    apply_fail,
    apply_partial_80,
    apply_success,
    auto_fail_stale_daily_tasks,
    can_edit_task,
    confirm_auto_fail,
    consent_activate,
    decline_series,
    editable_until,
    is_measurable,
    morning_window_date,
    msk_date,
    new_series_id,
    parse_goal_from_description,
    reverse_auto_fail_then_partial,
    reverse_auto_fail_then_success,
    sync_recurring_offers,
    to_aware_utc,
)

router = APIRouter()


def _get_user(db: Session, username: str) -> User:
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


def _normalize_remind_at(raw: Optional[str]) -> Optional[str]:
    """Accept '10:30' / '9:05' → 'HH:MM', empty → None."""
    if raw is None:
        return None
    s = str(raw).strip()
    if not s:
        return None
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", s)
    if not m:
        raise HTTPException(status_code=400, detail="remind_at must be HH:MM")
    hh, mm = int(m.group(1)), int(m.group(2))
    if hh > 23 or mm > 59:
        raise HTTPException(status_code=400, detail="remind_at out of range")
    return f"{hh:02d}:{mm:02d}"


def _task_response(task: UserTask) -> UserTaskResponse:
    until = editable_until(task.created_at)
    return UserTaskResponse(
        id=task.id,
        user_id=task.user_id,
        template_id=task.template_id,
        title=task.title,
        description=task.description,
        category=task.category,
        bid_amount=float(task.bid_amount or 0),
        difficulty=task.difficulty or "easy",
        period=task.period or "daily",
        outcome=task.outcome,
        is_completed=bool(task.is_completed),
        dispute_open=bool(getattr(task, "dispute_open", False)),
        completion_date=task.completion_date,
        streak_count=task.streak_count or 0,
        goal_value=task.goal_value,
        measure_unit=task.measure_unit,
        actual_value=task.actual_value,
        is_recurring=bool(getattr(task, "is_recurring", False)),
        series_id=getattr(task, "series_id", None),
        series_active=bool(getattr(task, "series_active", True)),
        awaiting_consent=bool(getattr(task, "awaiting_consent", False)),
        period_date=getattr(task, "period_date", None),
        remind_at=getattr(task, "remind_at", None),
        created_at=task.created_at,
        updated_at=task.updated_at,
        can_edit=can_edit_task(task),
        editable_until=until,
        can_partial=is_measurable(task) and not task.is_completed and not getattr(task, "awaiting_consent", False),
    )


def _ensure_day(db: Session, user: User) -> None:
    auto_fail_stale_daily_tasks(db, user)
    sync_recurring_offers(db, user)


@router.get("/templates", response_model=List[TaskTemplateResponse])
def get_task_templates(
    category: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    query = db.query(TaskTemplate)
    if category:
        query = query.filter(TaskTemplate.category == category)
    if search:
        query = query.filter(TaskTemplate.title.ilike(f"%{search}%"))
    return query.all()


@router.post("/templates", response_model=TaskTemplateResponse, status_code=status.HTTP_201_CREATED)
def create_task_template(
    template: TaskTemplateCreate,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    db_template = TaskTemplate(**template.model_dump())
    db.add(db_template)
    db.commit()
    db.refresh(db_template)
    return db_template


@router.get("/morning", response_model=MorningSummaryResponse)
def get_morning_summary(
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    db.refresh(user)

    today = msk_date()
    for_date = morning_window_date(today)

    closed = (
        db.query(UserTask)
        .filter(UserTask.user_id == user.id, UserTask.is_completed == True)  # noqa: E712
        .all()
    )

    success_count = 0
    failed_count = 0
    auto_failed_count = 0
    partial_count = 0
    bonuses_earned = 0.0
    stakes_lost = 0.0
    bubbles: List[MorningBubble] = []

    for task in closed:
        completed_day = msk_date(task.completion_date) if task.completion_date else None
        created_day = task.period_date or msk_date(task.created_at)
        belongs = completed_day == for_date or (
            task.outcome == "auto_failed" and created_day == for_date
        )
        if getattr(task, "dispute_open", False):
            if task.id not in {b.task.id for b in bubbles}:
                bubbles.append(
                    MorningBubble(
                        task=_task_response(task),
                        prompt="Сделал, но забыл отметить?",
                        kind="dispute",
                    )
                )
        if not belongs:
            continue

        if task.outcome == "success":
            success_count += 1
            bonuses_earned += bonus_for_stake(task.difficulty, float(task.bid_amount or 0))
        elif task.outcome == "partial_80":
            partial_count += 1
            stakes_lost += round(float(task.bid_amount or 0) * 0.5, 2)
        elif task.outcome == "auto_failed":
            auto_failed_count += 1
            stakes_lost += float(task.bid_amount or 0)
        elif task.outcome == "failed":
            failed_count += 1
            stakes_lost += float(task.bid_amount or 0)

    # Only consents due today or overdue — future ticks live on «Завтра» tab
    consent_offers: List[MorningBubble] = []
    for task in (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.awaiting_consent == True,  # noqa: E712
            UserTask.is_completed == False,  # noqa: E712
        )
        .all()
    ):
        pd = task.period_date
        if pd is not None and pd > today:
            continue
        if pd is not None and pd < today:
            label = "Пропущенный день серии — принять или остановить?"
        else:
            label = "Продолжить серию на сегодня?"
        consent_offers.append(
            MorningBubble(task=_task_response(task), prompt=label, kind="consent")
        )

    has_yesterday = (
        success_count + failed_count + auto_failed_count + partial_count > 0
        or len(bubbles) > 0
    )

    return MorningSummaryResponse(
        for_date=for_date,
        today=today,
        success_count=success_count,
        failed_count=failed_count,
        auto_failed_count=auto_failed_count,
        partial_count=partial_count,
        bonuses_earned=round(bonuses_earned, 2),
        stakes_lost=round(stakes_lost, 2),
        bubbles=bubbles,
        consent_offers=consent_offers,
        needs_attention=has_yesterday or len(consent_offers) > 0,
    )


@router.get("/history", response_model=HistoryResponse)
def get_task_history(
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    closed = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.is_completed == True,  # noqa: E712
            UserTask.outcome.isnot(None),
            UserTask.outcome != "cancelled",
        )
        .order_by(UserTask.completion_date.desc())
        .limit(80)
        .all()
    )
    groups: dict = {}
    order: list = []
    for task in closed:
        d = task.period_date or (
            msk_date(task.completion_date) if task.completion_date else msk_date(task.created_at)
        )
        if d not in groups:
            groups[d] = HistoryDayGroup(date=d)
            order.append(d)
        g = groups[d]
        item = _task_response(task)
        if task.outcome == "success":
            g.success.append(item)
        elif task.outcome == "partial_80":
            g.partial.append(item)
        elif task.outcome in ("failed", "auto_failed"):
            g.failed.append(item)
        else:
            g.other.append(item)
    return HistoryResponse(days=[groups[d] for d in order])


@router.get("/my-tasks", response_model=List[UserTaskResponse])
def get_user_tasks(
    status: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    query = db.query(UserTask).filter(UserTask.user_id == user.id)
    if status == "active":
        query = query.filter(
            UserTask.is_completed == False,  # noqa: E712
            UserTask.awaiting_consent == False,  # noqa: E712
        )
    elif status == "upcoming":
        # Next ticks waiting for consent (usually tomorrow for recurring daily)
        query = query.filter(
            UserTask.is_completed == False,  # noqa: E712
            UserTask.awaiting_consent == True,  # noqa: E712
        )
    elif status == "completed":
        query = query.filter(UserTask.is_completed == True)  # noqa: E712
    if category:
        query = query.filter(UserTask.category == category)
    tasks = query.order_by(UserTask.period_date.asc(), UserTask.created_at.desc()).all()
    return [_task_response(t) for t in tasks]


@router.get("/my-tasks/{task_id}", response_model=UserTaskResponse)
def get_user_task(
    task_id: int,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return _task_response(task)


@router.post("/my-tasks", response_model=UserTaskResponse, status_code=status.HTTP_201_CREATED)
def create_user_task(
    task: UserTaskCreate,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    active_tasks = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.is_completed == False,  # noqa: E712
            UserTask.awaiting_consent == False,  # noqa: E712
        )
        .count()
    )
    if active_tasks >= user.task_slots:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No available task slots.",
        )

    stake = stake_for_difficulty(task.difficulty)
    if user.points < stake:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance. Need {stake}, have {user.points}.",
        )

    user.points -= stake

    if task.template_id:
        template = db.query(TaskTemplate).filter(TaskTemplate.id == task.template_id).first()
        if not template:
            raise HTTPException(status_code=404, detail="Template not found")
        template.usage_count += 1

    goal = task.goal_value
    unit = task.measure_unit
    if goal is None:
        parsed_g, parsed_u = parse_goal_from_description(task.description)
        goal = parsed_g
        unit = unit or parsed_u

    series_id = new_series_id() if task.is_recurring else None
    remind_at = _normalize_remind_at(task.remind_at)

    db_task = UserTask(
        user_id=user.id,
        title=task.title,
        description=task.description,
        category=task.category,
        template_id=task.template_id,
        difficulty=task.difficulty,
        period=task.period,
        bid_amount=stake,
        is_completed=False,
        dispute_open=False,
        goal_value=goal,
        measure_unit=unit,
        is_recurring=bool(task.is_recurring),
        series_id=series_id,
        series_active=True if task.is_recurring else True,
        awaiting_consent=False,
        period_date=msk_date(),
        remind_at=remind_at,
    )
    try:
        db.add(db_task)
        db.commit()
        db.refresh(db_task)
    except Exception as exc:
        db.rollback()
        # surface schema/driver errors instead of opaque 500
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"DB save failed: {type(exc).__name__}: {str(exc)[:240]}",
        ) from exc
    return _task_response(db_task)


@router.post("/my-tasks/{task_id}/copy", response_model=UserTaskResponse, status_code=status.HTTP_201_CREATED)
def copy_user_task(
    task_id: int,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    """Clone title/category/measure/difficulty into a new active task (new stake)."""
    user = _get_user(db, token_data.username)
    _ensure_day(db, user)
    src = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not src:
        raise HTTPException(status_code=404, detail="Task not found")

    active_tasks = (
        db.query(UserTask)
        .filter(
            UserTask.user_id == user.id,
            UserTask.is_completed == False,  # noqa: E712
            UserTask.awaiting_consent == False,  # noqa: E712
        )
        .count()
    )
    if active_tasks >= user.task_slots:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No available task slots.",
        )

    difficulty = src.difficulty or "easy"
    stake = stake_for_difficulty(difficulty)
    if user.points < stake:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance. Need {stake}, have {user.points}.",
        )

    user.points -= stake
    title = (src.title or "Задача").strip()
    if not title.endswith("(копия)"):
        title = f"{title} (копия)"

    is_recurring = bool(getattr(src, "is_recurring", False))
    db_task = UserTask(
        user_id=user.id,
        title=title,
        description=src.description,
        category=src.category,
        template_id=src.template_id,
        difficulty=difficulty,
        period=src.period or "daily",
        bid_amount=stake,
        is_completed=False,
        dispute_open=False,
        goal_value=src.goal_value,
        measure_unit=src.measure_unit,
        is_recurring=is_recurring,
        series_id=new_series_id() if is_recurring else None,
        series_active=True if is_recurring else True,
        awaiting_consent=False,
        period_date=msk_date(),
        remind_at=getattr(src, "remind_at", None),
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return _task_response(db_task)


@router.patch("/my-tasks/{task_id}", response_model=UserTaskResponse)
def soft_update_user_task(
    task_id: int,
    body: UserTaskSoftUpdate,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.is_completed:
        raise HTTPException(status_code=400, detail="Closed task cannot be edited")
    if task.awaiting_consent:
        raise HTTPException(status_code=400, detail="Accept or decline the series offer first")

    data = body.model_dump(exclude_unset=True)

    # Recurring + category: anytime while open (do not affect stake)
    if "is_recurring" in data and data["is_recurring"] is not None:
        want = bool(data["is_recurring"])
        task.is_recurring = want
        if want and not task.series_id:
            task.series_id = new_series_id()
            task.series_active = True
        if not want:
            task.series_active = False

    if "category" in data and data["category"] is not None:
        cat = str(data["category"]).strip()
        if not cat:
            raise HTTPException(status_code=400, detail="Category cannot be empty")
        task.category = cat

    if "remind_at" in data:
        task.remind_at = _normalize_remind_at(data["remind_at"])

    soft_keys = {k: data[k] for k in ("title", "description", "goal_value", "measure_unit") if k in data}
    if soft_keys:
        if not can_edit_task(task):
            raise HTTPException(
                status_code=400,
                detail="Edit closed for this day. Category, remind_at and recurring can still change.",
            )
        if "title" in soft_keys and soft_keys["title"] is not None:
            title = soft_keys["title"].strip()
            if not title:
                raise HTTPException(status_code=400, detail="Title cannot be empty")
            task.title = title
        if "description" in soft_keys:
            task.description = soft_keys["description"]
        if "goal_value" in soft_keys:
            task.goal_value = soft_keys["goal_value"]
        if "measure_unit" in soft_keys:
            task.measure_unit = soft_keys["measure_unit"]

    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.put("/my-tasks/{task_id}/complete", response_model=UserTaskResponse)
def complete_task(
    task_id: int,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.awaiting_consent:
        raise HTTPException(status_code=400, detail="Accept series offer first")
    if task.is_completed:
        raise HTTPException(status_code=400, detail="Task already closed")

    apply_success(db, user, task)
    after_tick_closed(db, task)
    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.put("/my-tasks/{task_id}/partial", response_model=UserTaskResponse)
def partial_task(
    task_id: int,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.awaiting_consent:
        raise HTTPException(status_code=400, detail="Accept series offer first")
    if task.is_completed:
        raise HTTPException(status_code=400, detail="Task already closed")
    if not is_measurable(task):
        raise HTTPException(status_code=400, detail="~80% only for measurable tasks")

    try:
        apply_partial_80(db, user, task)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    after_tick_closed(db, task)
    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.put("/my-tasks/{task_id}/fail", response_model=UserTaskResponse)
def fail_task(
    task_id: int,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.awaiting_consent:
        raise HTTPException(status_code=400, detail="Accept series offer first")
    if task.is_completed:
        raise HTTPException(status_code=400, detail="Task already closed")

    apply_fail(db, user, task, outcome="failed")
    after_tick_closed(db, task)
    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.post("/my-tasks/{task_id}/dispute", response_model=UserTaskResponse)
def dispute_auto_fail(
    task_id: int,
    body: DisputeBody,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not getattr(task, "dispute_open", False) or task.outcome != "auto_failed":
        raise HTTPException(status_code=400, detail="No open dispute for this task")

    if body.action == "success":
        reverse_auto_fail_then_success(db, user, task)
        after_tick_closed(db, task)
    elif body.action == "partial_80":
        if not is_measurable(task):
            raise HTTPException(status_code=400, detail="~80% only for measurable tasks")
        reverse_auto_fail_then_partial(db, user, task)
        after_tick_closed(db, task)
    elif body.action == "confirm_fail":
        confirm_auto_fail(task)
        after_tick_closed(db, task)
    else:
        raise HTTPException(status_code=400, detail="Unknown dispute action")

    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.post("/my-tasks/{task_id}/consent", response_model=UserTaskResponse)
def series_consent(
    task_id: int,
    body: ConsentBody,
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    user = _get_user(db, token_data.username)
    task = db.query(UserTask).filter(UserTask.id == task_id, UserTask.user_id == user.id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if not task.awaiting_consent:
        raise HTTPException(status_code=400, detail="Task is not awaiting consent")

    if body.action == "accept":
        active = (
            db.query(UserTask)
            .filter(
                UserTask.user_id == user.id,
                UserTask.is_completed == False,  # noqa: E712
                UserTask.awaiting_consent == False,  # noqa: E712
            )
            .count()
        )
        if active >= user.task_slots:
            raise HTTPException(status_code=400, detail="No available task slots.")
        try:
            consent_activate(db, user, task)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        # If this was a missed-day pause offer, keep series_active as set by sync
        if task.period_date and task.period_date < msk_date():
            # missed day accepted — become active reserved task for that day (may auto_fail immediately if still old)
            pass
    elif body.action == "decline":
        decline_series(db, task)
    else:
        raise HTTPException(status_code=400, detail="Unknown consent action")

    db.commit()
    db.refresh(task)
    return _task_response(task)


@router.post("/dev/simulate-midnight")
def dev_simulate_midnight(
    db: Session = Depends(get_db),
    token_data: dict = Depends(get_current_user),
):
    if os.getenv("DEV_BOOTSTRAP_ADMIN", "1").lower() in ("0", "false", "no"):
        raise HTTPException(status_code=404, detail="Not found")

    user = _get_user(db, token_data.username)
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
    for task in open_daily:
        created = to_aware_utc(task.created_at)
        if created:
            shifted = created - timedelta(days=1)
            task.created_at = shifted.replace(tzinfo=None)
        if task.period_date:
            task.period_date = task.period_date - timedelta(days=1)
        elif task.period_date is None:
            task.period_date = msk_date() - timedelta(days=1)
    db.commit()
    closed = auto_fail_stale_daily_tasks(db, user)
    sync_recurring_offers(db, user)
    return {"closed": closed, "message": "Simulated MSK midnight for open daily tasks"}
