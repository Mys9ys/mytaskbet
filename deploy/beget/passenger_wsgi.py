# -*- coding: utf-8 -*-
"""WSGI-вход для Beget Passenger (FastAPI через a2wsgi).

PassengerPython должен указывать на PBS Python со SSL
(~/.local/pbs-python/bin/python3.11), НЕ на venv/bin/python —
иначе stdlib ищется в /install и падает encodings.
Пакеты берём из venv/lib/python3.11/site-packages.
"""
import os
import sys

SITE_ROOT = os.path.dirname(os.path.abspath(__file__))
if SITE_ROOT not in sys.path:
    sys.path.insert(0, SITE_ROOT)

# site-packages из venv (пакеты ставили offline-скриптом)
_venv_site = os.path.join(SITE_ROOT, "venv", "lib", "python3.11", "site-packages")
if os.path.isdir(_venv_site) and _venv_site not in sys.path:
    sys.path.insert(0, _venv_site)

# запасной вариант: pyllibs рядом
_pylibs = os.path.join(SITE_ROOT, "pylibs")
if os.path.isdir(_pylibs) and _pylibs not in sys.path:
    sys.path.insert(0, _pylibs)

from dotenv import load_dotenv

load_dotenv(os.path.join(SITE_ROOT, ".env"))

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
