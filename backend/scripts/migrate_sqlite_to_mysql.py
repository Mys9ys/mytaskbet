"""
Копирует данные из локального SQLite в MySQL (схема создаётся заново).

Пример:
  set DATABASE_URL=mysql+pymysql://user:pass@localhost:3306/mytaskbet
  .\\venv\\Scripts\\python.exe scripts\\migrate_sqlite_to_mysql.py --sqlite ./taskbet.db

Без --sqlite берёт backend/taskbet.db.
Не коммитит секреты: URL только из env.
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
load_dotenv(ROOT / ".env")

from fastapi_app.database.database import Base  # noqa: E402
from fastapi_app.models import bank, ranking, task, user  # noqa: F401, E402

# Порядок с учётом FK
TABLE_ORDER = [
    "users",
    "task_templates",
    "bank",
    "user_tasks",
    "task_bid_history",
    "bank_transactions",
    "reward_distributions",
    "rankings",
    "user_task_rankings",
]


def _engine(url: str) -> Engine:
    if url.startswith("sqlite"):
        return create_engine(url, connect_args={"check_same_thread": False})
    return create_engine(url)


def copy_table(src: Engine, dst: Engine, table: str) -> int:
    with src.connect() as sconn:
        rows = sconn.execute(text(f"SELECT * FROM {table}")).mappings().all()
    if not rows:
        return 0
    cols = list(rows[0].keys())
    col_list = ", ".join(f"`{c}`" for c in cols)
    placeholders = ", ".join(f":{c}" for c in cols)
    insert_sql = text(f"INSERT INTO `{table}` ({col_list}) VALUES ({placeholders})")
    with dst.begin() as dconn:
        for row in rows:
            dconn.execute(insert_sql, dict(row))
    return len(rows)


def main() -> int:
    parser = argparse.ArgumentParser(description="Миграция SQLite → MySQL")
    parser.add_argument(
        "--sqlite",
        default=str(ROOT / "taskbet.db"),
        help="Путь к SQLite файлу",
    )
    parser.add_argument(
        "--mysql-url",
        default=os.getenv("DATABASE_URL", ""),
        help="mysql+pymysql://... (или DATABASE_URL)",
    )
    parser.add_argument(
        "--wipe-mysql",
        action="store_true",
        help="DROP всех таблиц на MySQL перед копированием",
    )
    args = parser.parse_args()

    sqlite_path = Path(args.sqlite)
    if not sqlite_path.is_file():
        print(f"Нет SQLite файла: {sqlite_path}", file=sys.stderr)
        return 1
    mysql_url = (args.mysql_url or "").strip()
    if not mysql_url.startswith("mysql"):
        print(
            "Нужен MySQL URL: --mysql-url или DATABASE_URL=mysql+pymysql://...",
            file=sys.stderr,
        )
        return 1

    src = _engine(f"sqlite:///{sqlite_path.resolve().as_posix()}")
    dst = _engine(mysql_url)

    if args.wipe_mysql:
        Base.metadata.drop_all(bind=dst)
    Base.metadata.create_all(bind=dst)

    # Отключаем FK на время вставки (MySQL)
    with dst.begin() as conn:
        conn.execute(text("SET FOREIGN_KEY_CHECKS=0"))

    total = 0
    for name in TABLE_ORDER:
        if name not in Base.metadata.tables:
            continue
        try:
            n = copy_table(src, dst, name)
        except Exception as exc:  # noqa: BLE001
            print(f"  {name}: ошибка — {exc}", file=sys.stderr)
            with dst.begin() as conn:
                conn.execute(text("SET FOREIGN_KEY_CHECKS=1"))
            return 1
        print(f"  {name}: {n} строк")
        total += n

    with dst.begin() as conn:
        conn.execute(text("SET FOREIGN_KEY_CHECKS=1"))

    print(f"Готово. Всего строк: {total}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
