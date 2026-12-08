import os

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session
from sqlalchemy.schema import CreateColumn

from fastapi_app.database.database import Base, engine, SessionLocal
from fastapi_app.models import user, task, bank  # noqa: F401
from fastapi_app.models import ranking  # noqa: F401
from fastapi_app.models.user import User
from fastapi_app.utils.security import get_password_hash


def _sqlite_add_column_if_missing(conn, table: str, column: str, ddl: str) -> None:
    rows = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
    names = {row[1] for row in rows}
    if column not in names:
        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {ddl}"))


def _mysql_add_column_if_missing(conn, table: str, column: str, ddl: str) -> None:
    rows = conn.execute(
        text(
            "SELECT COUNT(*) AS c FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = :t AND COLUMN_NAME = :c"
        ),
        {"t": table, "c": column},
    ).fetchone()
    if rows and int(rows[0]) == 0:
        conn.execute(text(f"ALTER TABLE `{table}` ADD COLUMN {ddl}"))


def _mysql_sync_missing_columns(db_engine: Engine) -> None:
    """Add any model columns missing on existing MySQL tables (create_all won't alter)."""
    insp = inspect(db_engine)
    dialect = db_engine.dialect
    with db_engine.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if table.name not in insp.get_table_names():
                continue
            existing = {c["name"] for c in insp.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing:
                    continue
                # e.g. "title VARCHAR(255) NOT NULL" without PRIMARY KEY noise
                fragment = str(CreateColumn(col).compile(dialect=dialect))
                # CreateColumn already includes name + type + NULL/NOT NULL/DEFAULT
                conn.execute(text(f"ALTER TABLE `{table.name}` ADD COLUMN {fragment}"))


def bootstrap_schema(db_engine: Engine = engine) -> None:
    Base.metadata.create_all(bind=db_engine)
    url = str(db_engine.url)
    if url.startswith("sqlite"):
        with db_engine.begin() as conn:
            _sqlite_add_column_if_missing(conn, "users", "achievement_points", "achievement_points INTEGER DEFAULT 0")
            _sqlite_add_column_if_missing(conn, "users", "oauth_provider", "oauth_provider VARCHAR")
            _sqlite_add_column_if_missing(conn, "users", "oauth_sub", "oauth_sub VARCHAR")
            _sqlite_add_column_if_missing(conn, "user_tasks", "difficulty", "difficulty VARCHAR DEFAULT 'easy'")
            _sqlite_add_column_if_missing(conn, "user_tasks", "outcome", "outcome VARCHAR")
            _sqlite_add_column_if_missing(conn, "user_tasks", "period", "period VARCHAR DEFAULT 'daily'")
            _sqlite_add_column_if_missing(conn, "user_tasks", "dispute_open", "dispute_open BOOLEAN DEFAULT 0")
            _sqlite_add_column_if_missing(conn, "user_tasks", "goal_value", "goal_value FLOAT")
            _sqlite_add_column_if_missing(conn, "user_tasks", "measure_unit", "measure_unit VARCHAR")
            _sqlite_add_column_if_missing(conn, "user_tasks", "actual_value", "actual_value FLOAT")
            _sqlite_add_column_if_missing(conn, "user_tasks", "is_recurring", "is_recurring BOOLEAN DEFAULT 0")
            _sqlite_add_column_if_missing(conn, "user_tasks", "series_id", "series_id VARCHAR")
            _sqlite_add_column_if_missing(conn, "user_tasks", "series_active", "series_active BOOLEAN DEFAULT 1")
            _sqlite_add_column_if_missing(conn, "user_tasks", "awaiting_consent", "awaiting_consent BOOLEAN DEFAULT 0")
            _sqlite_add_column_if_missing(conn, "user_tasks", "period_date", "period_date DATE")
            _sqlite_add_column_if_missing(conn, "user_tasks", "remind_at", "remind_at VARCHAR")
            _sqlite_add_column_if_missing(conn, "task_templates", "fund_balance", "fund_balance INTEGER DEFAULT 0")
            _sqlite_add_column_if_missing(conn, "task_templates", "completion_count", "completion_count INTEGER DEFAULT 0")
    elif "mysql" in url:
        try:
            _mysql_sync_missing_columns(db_engine)
        except Exception:
            # Fallback explicit set if compiler path fails on host
            with db_engine.begin() as conn:
                _mysql_add_column_if_missing(conn, "users", "oauth_provider", "oauth_provider VARCHAR(32) NULL")
                _mysql_add_column_if_missing(conn, "users", "oauth_sub", "oauth_sub VARCHAR(128) NULL")
                _mysql_add_column_if_missing(conn, "users", "achievement_points", "achievement_points INT DEFAULT 0")
                _mysql_add_column_if_missing(conn, "user_tasks", "difficulty", "difficulty VARCHAR(32) DEFAULT 'easy'")
                _mysql_add_column_if_missing(conn, "user_tasks", "period", "period VARCHAR(32) DEFAULT 'daily'")
                _mysql_add_column_if_missing(conn, "user_tasks", "outcome", "outcome VARCHAR(32) NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "dispute_open", "dispute_open TINYINT(1) DEFAULT 0")
                _mysql_add_column_if_missing(conn, "user_tasks", "goal_value", "goal_value FLOAT NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "measure_unit", "measure_unit VARCHAR(64) NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "actual_value", "actual_value FLOAT NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "is_recurring", "is_recurring TINYINT(1) DEFAULT 0")
                _mysql_add_column_if_missing(conn, "user_tasks", "series_id", "series_id VARCHAR(64) NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "series_active", "series_active TINYINT(1) DEFAULT 1")
                _mysql_add_column_if_missing(conn, "user_tasks", "awaiting_consent", "awaiting_consent TINYINT(1) DEFAULT 0")
                _mysql_add_column_if_missing(conn, "user_tasks", "period_date", "period_date DATE NULL")
                _mysql_add_column_if_missing(conn, "user_tasks", "remind_at", "remind_at VARCHAR(16) NULL")
    _ensure_dev_admin_user()


def _ensure_dev_admin_user() -> None:
    """Local MVP: test account admin / admin (disable with DEV_BOOTSTRAP_ADMIN=0)."""
    if os.getenv("DEV_BOOTSTRAP_ADMIN", "1").lower() in ("0", "false", "no"):
        return
    db: Session = SessionLocal()
    try:
        pw = get_password_hash("admin")
        existing = db.query(User).filter(User.username == "admin").first()
        if existing:
            existing.hashed_password = pw
            db.commit()
            return
        db.add(
            User(
                username="admin",
                email="admin@mytaskbet.local",
                hashed_password=pw,
            )
        )
        db.commit()
    finally:
        db.close()
