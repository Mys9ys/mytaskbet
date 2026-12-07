# Выкат на Beget (shared)

См. полную инструкцию: [docs/BEGET.md](../../docs/BEGET.md).

Кратко:

1. MySQL в панели → `DATABASE_URL=mysql+pymysql://...`
2. VK Redirect: `https://mytaskbet.ru/api/auth/oauth/vk/callback`
3. `npm run build` в `web/` → содержимое в `public_html/`
4. На сервер: `passenger_wsgi.py`, `.htaccess` (из `htaccess`), `fastapi_app/`, `.env`, `venv` + `pip install -r requirements.txt`
5. `touch tmp/restart.txt`
