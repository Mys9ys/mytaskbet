#!/bin/bash
# Ставит готовый Python 3.11 СО SSL (python-build-standalone), без сборки из исходников.
# Внутри (docker):
#   bash deploy/beget/install_python_ssl.sh
# Потом:
#   bash deploy/beget/install_offline.sh

set -e
PREFIX="${HOME}/.local/pbs-python"
URL="https://github.com/astral-sh/python-build-standalone/releases/download/20260325/cpython-3.11.15+20260325-x86_64-unknown-linux-gnu-install_only_stripped.tar.gz"
TMP="${HOME}/.beget/tmp/pbs-python.tgz"

mkdir -p "${HOME}/.beget/tmp" "$PREFIX"
echo "Качаю Python со SSL (~30MB)…"
wget -O "$TMP" "$URL"
echo "Распаковываю в $PREFIX …"
rm -rf "$PREFIX"/*
tar -xzf "$TMP" -C "$PREFIX" --strip-components=1

PY="$PREFIX/bin/python3.11"
"$PY" -V
"$PY" -c "import ssl; print('ssl ok', ssl.OPENSSL_VERSION)"

echo
echo "Готово. Дальше из public_html:"
echo "  export PBS_PYTHON=$PY"
echo "  bash deploy/beget/install_offline.sh"
echo "  # в .htaccess PassengerPython = \$(pwd)/venv/bin/python"
