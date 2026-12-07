from sqlalchemy import Column, Integer, String, Text, Float, Boolean, DateTime, Date, ForeignKey
from sqlalchemy.sql import func
from ..database.database import Base


class TaskTemplate(Base):
    __tablename__ = "task_templates"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), index=True, nullable=False)
    description = Column(Text)
    category = Column(String(64), index=True)
    average_bid = Column(Float, default=0.0)
    max_allowed_bid = Column(Float, default=0.0)
    usage_count = Column(Integer, default=0)
    fund_balance = Column(Integer, default=0)
    completion_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<TaskTemplate(title='{self.title}', average_bid={self.average_bid})>"


class UserTask(Base):
    __tablename__ = "user_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    template_id = Column(Integer, ForeignKey("task_templates.id"))
    title = Column(String(255), nullable=False)
    description = Column(Text)
    category = Column(String(64), index=True)
    bid_amount = Column(Float, nullable=False)  # Reserved stake (0 while awaiting consent)
    difficulty = Column(String(32), default="easy", nullable=False)
    period = Column(String(32), default="daily", nullable=False)  # daily | weekly | monthly
    outcome = Column(String(32), nullable=True)  # success | failed | auto_failed | partial_80
    is_completed = Column(Boolean, default=False)
    dispute_open = Column(Boolean, default=False)
    completion_date = Column(DateTime(timezone=True))
    streak_count = Column(Integer, default=0)
    # Measurability
    goal_value = Column(Float, nullable=True)
    measure_unit = Column(String(64), nullable=True)  # pages | minutes | km | custom label
    actual_value = Column(Float, nullable=True)
    # Recurring series (thin MVP)
    is_recurring = Column(Boolean, default=False)
    series_id = Column(String(64), index=True, nullable=True)
    series_active = Column(Boolean, default=True)
    awaiting_consent = Column(Boolean, default=False)
    period_date = Column(Date, nullable=True)  # MSK calendar day this tick is for
    remind_at = Column(String(16), nullable=True)  # local time "HH:MM" for future push / banner
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    def __repr__(self):
        return f"<UserTask(title='{self.title}', bid_amount={self.bid_amount}, completed={self.is_completed})>"


class TaskBidHistory(Base):
    __tablename__ = "task_bid_history"

    id = Column(Integer, primary_key=True, index=True)
    task_template_id = Column(Integer, ForeignKey("task_templates.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    bid_amount = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    def __repr__(self):
        return f"<TaskBidHistory(task_id={self.task_template_id}, user_id={self.user_id}, bid_amount={self.bid_amount})>"
