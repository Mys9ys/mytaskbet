# Local development (MVP)

## Backend

```powershell
cd d:\OSPanel\home\mytaskbet\backend
.\venv\Scripts\activate
python main.py
```

API: http://127.0.0.1:8000 — docs at http://127.0.0.1:8000/docs

Database: `backend/taskbet.db` (SQLite). Schema auto-updates on startup via `bootstrap_schema()`.

## Web (primary)

```powershell
cd d:\OSPanel\home\mytaskbet\web
npm install
npm run dev
```

Open **http://127.0.0.1:5174** — Vite proxies `/api` → `http://127.0.0.1:8000`.

Soft Split: Сегодня / Создать / История / Рейтинг / Профиль + login/register.

## Mobile (Android, frozen — optional)

```powershell
cd d:\OSPanel\home\mytaskbet\myTaskBet
npm install
npm start
# other terminal:
npm run android
```

API URL: `myTaskBet/src/config.ts` → `DEV_API_HOST`.

| Device | `DEV_API_HOST` |
|--------|----------------|
| **LDPlayer** / телефон по Wi‑Fi | IP ПК в LAN (`ipconfig`, напр. `192.168.1.12`) |
| Android Studio AVD | `10.0.2.2` |

Backend слушает `0.0.0.0:8000` — с эмулятора нужен именно LAN‑IP, не `127.0.0.1`.  
Если «Network Error» — разрешите Python/Firewall для частной сети и проверьте в браузере LDPlayer: `http://192.168.1.12:8000/health`.

### LDPlayer

1. Запустите инстанс LDPlayer.
2. **Настройки** → прочие → **ADB debugging** (вкл.).
3. Подключите ADB (путь к `adb.exe` из папки LDPlayer или Android SDK):

   ```powershell
   adb connect 127.0.0.1:5555
   adb devices
   ```

   Порт может быть `5555`, `5557` и т.д. — смотрите в настройках LDPlayer / «Многократный запуск».

4. `ANDROID_HOME` должен указывать на Android SDK (часто ставится с Android Studio). В `myTaskBet/android/local.properties`:

   ```properties
   sdk.dir=C\:\\Users\\YOU\\AppData\\Local\\Android\\Sdk
   ```

5. `npm run android` — сборка ставится на подключённый LDPlayer.

## First run

1. Start backend.
2. Open app → **Регистрация** (username: latin letters and digits only, password ≥ 6) or **admin / admin**.
3. Create task → reserve 20/50/100 → **Выполнено** / **Не выполнено**.

## Day loop (edit + morning)

- Soft edit: `PATCH /api/tasks/my-tasks/{id}` — only `title` / `description`, **2 hours** after create. Difficulty / period / stake locked.
- Midnight (Europe/Moscow): open **daily** tasks from a previous MSK day → `outcome=auto_failed`, `dispute_open=true`.
- Morning: `GET /api/tasks/morning` → yesterday summary + bubbles. Dispute: `POST .../dispute` with `{ "action": "success" | "confirm_fail" }`.
- Dev shortcut (test bubbles tonight): `POST /api/tasks/dev/simulate-midnight` (Bearer token). Disabled if `DEV_BOOTSTRAP_ADMIN=0`.

## Release build (later)

Signed AAB from `myTaskBet/android` — set production `API_BASE_URL` in `src/config.ts` before release.
