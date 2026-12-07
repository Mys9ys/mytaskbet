# -*- coding: utf-8 -*-
"""WSGI-вход для Beget Passenger (FastAPI через a2wsgi).

Ожидаемая раскладка (после fix_layout.sh):
  ~/mytaskbet.ru/
    passenger_wsgi.py  ← этот файл
    .htaccess
    .env
    fastapi_app/
    requirements.txt
    venv/
    public_html/       ← статика SPA (index.html)
"""
import os
import sys

SITE_ROOT = os.path.dirname(os.path.abspath(__file__))
if SITE_ROOT not in sys.path:
    sys.path.insert(0, SITE_ROOT)

_venv_site = os.path.join(SITE_ROOT, "venv", "lib")
if os.path.isdir(_venv_site):
    for name in os.listdir(_venv_site):
        if name.startswith("python"):
            site = os.path.join(_venv_site, name, "site-packages")
            if os.path.isdir(site) and site not in sys.path:
                sys.path.insert(0, site)

from dotenv import load_dotenv

load_dotenv(os.path.join(SITE_ROOT, ".env"))

# Статика: deploy/beget/www (коммит сборки) → www → web/dist → .
if not os.getenv("STATIC_DIR"):
    for candidate in (
        "deploy/beget/www",
        "www",
        "web/dist",
        "public_html",
        ".",
    ):
        path = os.path.join(SITE_ROOT, candidate)
        if os.path.isfile(os.path.join(path, "index.html")):
            os.environ["STATIC_DIR"] = path
            break

from a2wsgi import ASGIMiddleware
from fastapi_app.main import app

application = ASGIMiddleware(app)
