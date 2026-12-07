"""Current schema for MySQL (fresh deploy).

Revision ID: 20260407_mysql
Revises: 115a0fa6cb25
Create Date: 2026-04-07

На пустом MySQL проще: bootstrap create_all + alembic stamp head.
Эта ревизия — no-op мост после устаревшей initial; схема = модели SQLAlchemy.
"""
from typing import Sequence, Union

revision: str = "20260407_mysql"
down_revision: Union[str, Sequence[str], None] = "115a0fa6cb25"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Схема поддерживается bootstrap_schema() / create_all под актуальные модели.
    # Для новой MySQL БД: create_all, затем `alembic stamp head`.
    pass


def downgrade() -> None:
    pass
