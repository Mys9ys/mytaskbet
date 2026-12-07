# -*- coding: utf-8 -*-
"""WSGI-вход для Beget Passenger (FastAPI через a2wsgi).

Положи этот файл в корень сайта вместе с пакетом fastapi_app, .env и public_html (статика).
"""
import os
import sys

SITE_ROOT = os.path.dirname(os.path.abspath(__file__))
if SITE_ROOT not in sys.path:
    sys.path.insert(0, SITE_ROOT)

# virtualenv site-packages (поправь путь под свой аккаунт Beget при необходимости)
_venv_site = os.path.join(SITE_ROOT, "venv", "lib")
if os.path.isdir(_venv_site):
    for name in os.listdir(_venv_site):
        if name.startswith("python"):
            site = os.path.join(_venv_site, name, "site-packages")
            if os.path.isdir(site) and site not in sys.path:
                sys.path.insert(0, site)

from dotenv import load_dotenv

load_dotenv(os.path.join(SITE_ROOT, ".env"))

# Статика SPA (сборка web/dist → public_html)
os.environ.setdefault("STATIC_DIR", os.path.join(SITE_ROOT, "public_html"))

from a2wsgi import ASGIMiddleware
from fastapi_app.main import app

application = ASGIMiddleware(app)
