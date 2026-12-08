#!/bin/bash
# Офлайн-установка зависимостей на Beget (пакеты из deploy/beget/wheels).
# Запуск внутри (docker) из public_html:
#   bash deploy/beget/install_offline.sh

set -e
cd "$(dirname "$0")/../.."
ROOT="$(pwd)"
if [ ! -f "$ROOT/passenger_wsgi.py" ] && [ -d "$HOME/mytaskbet.ru/public_html" ]; then
  ROOT="$HOME/mytaskbet.ru/public_html"
  cd "$ROOT"
fi

PY="${PBS_PYTHON:-}"
if [ -z "$PY" ]; then
  if [ -x "$ROOT/pbs-python/bin/python3.11" ]; then
    PY="$ROOT/pbs-python/bin/python3.11"
  elif [ -x "${HOME}/.local/pbs-python/bin/python3.11" ]; then
    PY="${HOME}/.local/pbs-python/bin/python3.11"
  else
    PY="${HOME}/.local/bin/python3.11"
  fi
fi
WHEELS="$ROOT/deploy/beget/wheels"

if [ ! -x "$PY" ]; then
  echo "Нет Python: $PY"
  echo "Сначала: bash deploy/beget/install_python_ssl.sh"
  exit 1
fi

if ! "$PY" -c "import ssl" 2>/dev/null; then
  echo "У $PY нет ssl. Нужен install_python_ssl.sh в каталог сайта."
  exit 1
fi

echo "== Python =="
"$PY" -V
"$PY" -c "import ssl; print('ssl ok')"

echo "== ensurepip =="
"$PY" -m ensurepip --upgrade || true

echo "== venv (только site-packages; Passenger крутит pbs-python) =="
rm -rf "$ROOT/venv"
"$PY" -m venv "$ROOT/venv" --copies || "$PY" -m venv "$ROOT/venv"
# shellcheck disable=SC1091
source "$ROOT/venv/bin/activate"
python -m ensurepip --upgrade || true
python -m pip install --upgrade pip --no-index --find-links="$WHEELS" || true

REQ="$ROOT/backend/requirements.txt"
if [ ! -f "$REQ" ]; then
  REQ="$ROOT/requirements.txt"
fi
cp -f "$REQ" "$ROOT/requirements.txt"

echo "== packages from wheels =="
python -m pip install --no-index --find-links="$WHEELS" -r "$REQ"

echo "== check under PBS interpreter + venv site-packages =="
export PYTHONPATH="$ROOT/venv/lib/python3.11/site-packages${PYTHONPATH:+:$PYTHONPATH}"
"$PY" -c "import sys; sys.path.insert(0, '$ROOT'); sys.path.insert(0, '$ROOT/venv/lib/python3.11/site-packages'); import fastapi, a2wsgi, pymysql; print('ok', fastapi.__version__)"

chmod -R a+rX "$ROOT/pbs-python" "$ROOT/venv" 2>/dev/null || true
mkdir -p "$ROOT/tmp"
touch "$ROOT/tmp/restart.txt"
echo "Готово."
echo "PassengerPython = $PY"
echo "cp deploy/beget/htaccess .htaccess && cp deploy/beget/passenger_wsgi.py . && touch tmp/restart.txt"
