#!/bin/bash
# Создать/обновить таблицы MySQL на Beget (create_all + oauth-колонки).
# Из public_html внутри (docker):
#   bash deploy/beget/init_db.sh

set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
export PYTHONPATH="$ROOT/venv/lib/python3.11/site-packages${PYTHONPATH:+:$PYTHONPATH}"
PY="${PBS_PYTHON:-$ROOT/pbs-python/bin/python3.11}"

"$PY" - <<'PY'
import os, sys
sys.path.insert(0, os.getcwd())
from dotenv import load_dotenv
load_dotenv(".env")
from sqlalchemy import inspect, text
from fastapi_app.database.database import engine
from fastapi_app.database.bootstrap import bootstrap_schema

print("DATABASE_URL dialect:", engine.url.get_backend_name())
bootstrap_schema()
insp = inspect(engine)
tables = insp.get_table_names()
print("tables:", tables)
if "users" in tables:
    cols = [c["name"] for c in insp.get_columns("users")]
    print("users columns:", cols)
with engine.connect() as conn:
    n = conn.execute(text("SELECT COUNT(*) FROM users")).scalar()
    print("users count:", n)
print("OK")
PY
