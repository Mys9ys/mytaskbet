from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, List, Literal


Difficulty = Literal["easy", "medium", "hard"]
TaskPeriod = Literal["daily", "weekly", "monthly"]
DisputeAction = Literal["success", "confirm_fail", "partial_80"]
ConsentAction = Literal["accept", "decline"]


class TaskTemplateBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None


class TaskTemplateCreate(TaskTemplateBase):
    pass


class TaskTemplateUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None


class TaskTemplateResponse(TaskTemplateBase):
    id: int
    average_bid: float = 0.0
    max_allowed_bid: float = 0.0
    usage_count: int = 0
    fund_balance: int = 0
    completion_count: int = 0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserTaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: Optional[str] = None


class UserTaskCreate(UserTaskBase):
    difficulty: Difficulty = "easy"
    period: TaskPeriod = "daily"
    template_id: Optional[int] = None
    goal_value: Optional[float] = None
    measure_unit: Optional[str] = None
    is_recurring: bool = False
    remind_at: Optional[str] = None  # "HH:MM"


class UserTaskSoftUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    goal_value: Optional[float] = None
    measure_unit: Optional[str] = None
    is_recurring: Optional[bool] = None
    remind_at: Optional[str] = None


class UserTaskResponse(UserTaskBase):
    id: int
    user_id: int
    template_id: Optional[int] = None
    bid_amount: float
    difficulty: Difficulty = "easy"
    period: TaskPeriod = "daily"
    outcome: Optional[str] = None
    is_completed: bool = False
    dispute_open: bool = False
    completion_date: Optional[datetime] = None
    streak_count: int = 0
    goal_value: Optional[float] = None
    measure_unit: Optional[str] = None
    actual_value: Optional[float] = None
    is_recurring: bool = False
    series_id: Optional[str] = None
    series_active: bool = True
    awaiting_consent: bool = False
    period_date: Optional[date] = None
    remind_at: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    can_edit: bool = False
    editable_until: Optional[datetime] = None
    can_partial: bool = False

    class Config:
        from_attributes = True


class DisputeBody(BaseModel):
    action: DisputeAction


class ConsentBody(BaseModel):
    action: ConsentAction


class MorningBubble(BaseModel):
    task: UserTaskResponse
    prompt: str = "Сделал, но забыл отметить?"
    kind: str = "dispute"  # dispute | consent


class MorningSummaryResponse(BaseModel):
    for_date: date
    today: date
    success_count: int = 0
    failed_count: int = 0
    auto_failed_count: int = 0
    partial_count: int = 0
    bonuses_earned: float = 0.0
    stakes_lost: float = 0.0
    bubbles: List[MorningBubble] = []
    consent_offers: List[MorningBubble] = []
    needs_attention: bool = False


class HistoryDayGroup(BaseModel):
    date: date
    success: List[UserTaskResponse] = []
    failed: List[UserTaskResponse] = []
    partial: List[UserTaskResponse] = []
    other: List[UserTaskResponse] = []


class HistoryResponse(BaseModel):
    days: List[HistoryDayGroup] = []


class TaskBidHistoryBase(BaseModel):
    task_template_id: int
    user_id: int
    bid_amount: float


class TaskBidHistoryCreate(TaskBidHistoryBase):
    pass


class TaskBidHistoryResponse(TaskBidHistoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True
