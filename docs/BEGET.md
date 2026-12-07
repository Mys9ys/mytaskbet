# Боевой выкат на Beget (обычный хостинг, без VPS)

Домен: **mytaskbet.ru**. API = FastAPI через **Passenger + a2wsgi**. БД = **MySQL** из панели Beget.

Shared PHP «как есть» FastAPI не поднимет — нужен Python/Passenger (есть на обычном Beget, SSH).

## 1. MySQL в панели

1. Создай БД и пользователя, выдай все права.
2. Хост обычно `localhost` или вида `*.mysql.beget.tech` — смотри панель.
3. URL для `.env`:

```env
DATABASE_URL=mysql+pymysql://USER:PASS@HOST:3306/DBNAME
```

### Миграция с локального SQLite

На ПК (из `backend/`), когда MySQL уже доступен (или туннель):

```powershell
cd d:\OSPanel\home\mytaskbet\backend
.\venv\Scripts\pip.exe install -r requirements.txt
$env:DATABASE_URL='mysql+pymysql://USER:PASS@HOST:3306/DBNAME'
.\venv\Scripts\python.exe scripts\migrate_sqlite_to_mysql.py --wipe-mysql
```

Пустая БД на сервере: при старте приложения `bootstrap_schema()` сделает `create_all`.

## 2. VK ID

В кабинете VK Trusted Redirect URL **обязательно**:

```text
https://mytaskbet.ru/api/auth/oauth/vk/callback
```

(не `/api/auth/vk/callback` — нужен сегмент `/oauth`).

Локально дополнительно: `http://127.0.0.1:8000/api/auth/oauth/vk/callback`.

В `.env` на сервере:

```env
VK_CLIENT_ID=...
VK_CLIENT_SECRET=...
OAUTH_PUBLIC_BASE_URL=https://mytaskbet.ru
OAUTH_WEB_REDIRECT=https://mytaskbet.ru/oauth/callback
JWT_SECRET_KEY=длинная_случайная_строка
DEV_BOOTSTRAP_ADMIN=0
```

## 3. Рабочий процесс (как договорились)

**Собираем у нас → коммитим в git → на бою только pull.** На Beget `npm` / сборки нет (как уфегиум: залил готовое).

На ПК после правок фронта:

```powershell
cd d:\OSPanel\home\mytaskbet
.\scripts\build-web-for-beget.ps1
git add deploy/beget/www
git commit -m "Update Beget www build"
git push
```

Готовая статика в репо: **`deploy/beget/www/`** (копия `web/dist`).

## 4. На Beget (без сборки)

Документ-рут — `public_html`. Репо уже может лежать прямо там.

### Если уже сделал `git clone … .` внутри `public_html`

```bash
cd ~/mytaskbet.ru/public_html
git pull
bash deploy/beget/fix_layout.sh
```

Сборка лежит в `deploy/beget/www`. **Копировать в корень не нужно** — в корне кладём `.htaccess`, он отдаёт файлы из `www`:

```bash
cd ~/mytaskbet.ru/public_html
git pull
cp deploy/beget/htaccess .htaccess
cp deploy/beget/passenger_wsgi.py .
cp -a backend/fastapi_app .
cp backend/requirements.txt .
```

Проверка: в корне есть `.htaccess`, сайт открывается с `/` без 403.

### Python на Beget (важно)

1. Обычный SSH **без** `(docker)` → `python3` нет. Вход: `ssh localhost -p222` (пароль ещё раз).
2. Системный `python3` часто **3.6/3.7** → `fastapi>=0.95` не ставится. Нужен **≥ 3.9** (лучше 3.11 в `~/.local`).

Проверка:

```bash
python3 -V
ls /usr/bin/python3*
```

Если только старый Python — собрать 3.11 (один раз, ~10–20 мин), внутри `(docker)`:

```bash
mkdir -p ~/.beget/tmp && cd ~/.beget/tmp
wget https://www.python.org/ftp/python/3.11.9/Python-3.11.9.tgz
tar xf Python-3.11.9.tgz && cd Python-3.11.9
./configure --prefix=$HOME/.local --enable-optimizations
make -j2 && make install
~/.local/bin/python3.11 -V
```

Потом окружение сайта:

```bash
cd ~/mytaskbet.ru/public_html
rm -rf venv
~/.local/bin/python3.11 -m pip install --user virtualenv
~/.local/bin/python3.11 -m virtualenv venv
source venv/bin/activate
pip install -U pip
pip install -r requirements.txt
which python
mkdir -p tmp && touch tmp/restart.txt
```

В `.htaccess`:

```apache
PassengerPython /home/m/mys9ys9ka/mytaskbet.ru/public_html/venv/bin/python
```

`.env` рядом с `passenger_wsgi.py` (см. выше).

## 5. DNS

A-запись `mytaskbet.ru` → IP обычного хостинга Beget. HTTPS — бесплатный SSL в панели.

## 6. Проверка

- `https://mytaskbet.ru/health` → `{"status":"healthy"}`
- `https://mytaskbet.ru/api/auth/oauth/providers` → `{"providers":["vk"]}`
- Логин / «Войти через ВКонтакте» → `/oauth/callback` → Сегодня
- Создать задачу → готово / провал

## Что нужно от тебя в GUI

1. Поправить Redirect в VK (см. выше).
2. Создать MySQL и прислать (или сам вписать в `.env`) user/pass/host/dbname.
3. DNS домена на Beget + SSL.
4. SSH/файловый менеджер — залить файлы (пароль панели только ты).
