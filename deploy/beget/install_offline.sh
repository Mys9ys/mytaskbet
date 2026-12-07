#!/bin/bash
# Офлайн-установка зависимостей на Beget (Python 3.11 без SSL в pip).
# Запуск внутри (docker):
#   cd ~/mytaskbet.ru/public_html && bash deploy/beget/install_offline.sh

set -e
cd "$(dirname "$0")/../.."
ROOT="$(pwd)"
PY="${PBS_PYTHON:-}"
if [ -z "$PY" ]; then
  if [ -x "${HOME}/.local/pbs-python/bin/python3.11" ]; then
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
  echo "У $PY нет ssl (_ssl). Нужен install_python_ssl.sh, не самосборный ~/.local/bin/python3.11"
  exit 1
fi

echo "== Python =="
"$PY" -V

echo "== ensurepip (офлайн) =="
"$PY" -m ensurepip --upgrade || true

echo "== venv =="
rm -rf "$ROOT/venv"
"$PY" -m venv "$ROOT/venv" --copies || "$PY" -m venv "$ROOT/venv"

# shellcheck disable=SC1091
source "$ROOT/venv/bin/activate"
python -m ensurepip --upgrade || true
python -m pip install --upgrade pip --no-index --find-links="$WHEELS" || true

echo "== packages from wheels =="
REQ="$ROOT/backend/requirements.txt"
if [ ! -f "$REQ" ]; then
  REQ="$ROOT/requirements.txt"
fi
cp -f "$REQ" "$ROOT/requirements.txt"
python -m pip install --no-index --find-links="$WHEELS" -r "$REQ"

echo "== check =="
python -c "import fastapi, a2wsgi, pymysql; print('ok', fastapi.__version__)"
which python
mkdir -p "$ROOT/tmp"
touch "$ROOT/tmp/restart.txt"
echo "Готово. В .htaccess: PassengerPython $(which python)"
