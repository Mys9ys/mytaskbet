#!/bin/bash
# Починить раскладку, если git clone сделали ВНУТРЬ public_html.
# Запуск: bash deploy/beget/fix_layout.sh
# Из каталога репозитория (сейчас это ~/mytaskbet.ru/public_html).

set -e
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
SITE="$(dirname "$REPO")"
# Если репо = public_html, SITE = mytaskbet.ru
if [ "$(basename "$REPO")" = "public_html" ]; then
  SITE="$(dirname "$REPO")"
  echo "Репо в public_html → перенос в $SITE/app"
  if [ -d "$SITE/app" ]; then
    echo "Уже есть $SITE/app — остановись и проверь вручную"
    exit 1
  fi
  mv "$REPO" "$SITE/app"
  mkdir -p "$SITE/public_html"
  REPO="$SITE/app"
fi

cd "$REPO"
echo "REPO=$REPO"
echo "SITE=$SITE"

cp -f deploy/beget/passenger_wsgi.py "$SITE/"
cp -f deploy/beget/htaccess "$SITE/.htaccess"
cp -a backend/fastapi_app "$SITE/"
cp -f backend/requirements.txt "$SITE/"
cp -a deploy/beget/www/. "$SITE/public_html/"

# Если Beget ищет passenger только в public_html — дублируем вход
cp -f deploy/beget/passenger_wsgi.py "$SITE/public_html/"
cp -f deploy/beget/htaccess "$SITE/public_html/.htaccess"
# fastapi_app для passenger из public_html: симлинк или тот же SITE
# Passenger обычно стартует из корня сайта; на Beget часто public_html.
# Классика Beget: passenger_wsgi.py лежит рядом с приложением.
# Дублируем пакет рядом с public_html copy:
ln -sfn "$SITE/fastapi_app" "$SITE/public_html/fastapi_app" 2>/dev/null || cp -a "$SITE/fastapi_app" "$SITE/public_html/"
ln -sfn "$SITE/requirements.txt" "$SITE/public_html/requirements.txt" 2>/dev/null || true

mkdir -p "$SITE/tmp" "$SITE/public_html/tmp"
touch "$SITE/tmp/restart.txt" "$SITE/public_html/tmp/restart.txt"

echo "Готово."
echo "Дальше:"
echo "  cd $SITE"
echo "  python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt"
echo "  Поправь PassengerPython в .htaccess на полный путь к venv/bin/python"
echo "  Создай $SITE/.env (см. docs/BEGET.md)"
