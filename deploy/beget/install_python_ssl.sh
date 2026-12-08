#!/bin/bash
# Готовый Python 3.11 со SSL ВНУТРИ сайта (Beget ACL: Passenger не читает ~/.local).
# Внутри (docker), из public_html:
#   bash deploy/beget/install_python_ssl.sh

set -e
SITE_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# если скрипт из deploy/beget, корень репо/сайта = public_html
if [ "$(basename "$SITE_ROOT")" != "public_html" ] && [ -d "$HOME/mytaskbet.ru/public_html" ]; then
  SITE_ROOT="$HOME/mytaskbet.ru/public_html"
fi
PREFIX="$SITE_ROOT/pbs-python"
URL="https://github.com/astral-sh/python-build-standalone/releases/download/20260325/cpython-3.11.15+20260325-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz"
TMP="${HOME}/.beget/tmp/pbs-python.tgz"

mkdir -p "${HOME}/.beget/tmp" "$PREFIX"
echo "SITE_ROOT=$SITE_ROOT"
echo "Качаю Python со SSL (~30MB)…"
wget -O "$TMP" "$URL"
echo "Распаковываю в $PREFIX …"
rm -rf "$PREFIX"/*
tar -xzf "$TMP" -C "$PREFIX" --strip-components=1

# права: каталог сайта должен быть исполняемым для pool-юзера Beget
chmod -R a+rX "$PREFIX" || true

PY="$PREFIX/bin/python3.11"
"$PY" -V
"$PY" -c "import ssl; print('ssl ok', ssl.OPENSSL_VERSION)"

echo
echo "Готово: $PY"
echo "Дальше:"
echo "  bash deploy/beget/install_offline.sh"
echo "  cp deploy/beget/htaccess .htaccess"
echo "  cp deploy/beget/passenger_wsgi.py ."
echo "  touch tmp/restart.txt"
