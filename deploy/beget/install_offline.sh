#!/bin/bash
# Офлайн-установка зависимостей на Beget (Python 3.11 без SSL в pip).
# Запуск внутри (docker):
#   cd ~/mytaskbet.ru/public_html && bash deploy/beget/install_offline.sh

set -e
cd "$(dirname "$0")/../.."
ROOT="$(pwd)"
PY="${HOME}/.local/bin/python3.11"
WHEELS="$ROOT/deploy/beget/wheels"

if [ ! -x "$PY" ]; then
  echo "Нет $PY — сначала собери Python 3.11 в ~/.local"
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
python -m pip install --no-index --find-links="$WHEELS" -r "$ROOT/requirements.txt"

echo "== check =="
python -c "import fastapi, a2wsgi, pymysql; print('ok', fastapi.__version__)"
which python
mkdir -p "$ROOT/tmp"
touch "$ROOT/tmp/restart.txt"
echo "Готово. В .htaccess: PassengerPython $(which python)"
