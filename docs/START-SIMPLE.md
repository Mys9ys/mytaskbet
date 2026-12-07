# Запуск «с нуля» (web-first)

Сейчас основной клиент — **сайт** в `web/`. Android/LDPlayer не нужны для проверки геймплея. VK Mini App — после того как сайт крутится на домене.

---

## 1. Backend

```powershell
cd d:\OSPanel\home\mytaskbet\backend
.\venv\Scripts\python.exe main.py
```

Проверка: **http://127.0.0.1:8000/health** и **http://127.0.0.1:8000/docs**

Окно с `python main.py` не закрывайте.

---

## 2. Сайт

```powershell
cd d:\OSPanel\home\mytaskbet\web
npm install
npm run dev
```

Откройте **http://127.0.0.1:5174**

1. Регистрация (логин латиницей, пароль ≥ 6) или вход  
2. Создать задачу → Сегодня → Готово / Провал  
3. Профиль → слоты дня за очки достижений  

API ходит через Vite proxy `/api` → `:8000`.

---

## 3. Бой (Beget shared + MySQL)

Домен **mytaskbet.ru**. Без VPS: Python Passenger + MySQL. Инструкция: `docs/BEGET.md`. VK ID: `docs/VK-OAUTH.md`.

Миграция локальной SQLite → MySQL: `backend/scripts/migrate_sqlite_to_mysql.py`.

| Шаг | Что |
|-----|-----|
| Домен | DNS → обычный Beget, `web/dist` + FastAPI (Passenger) |
| VK Mini App | После сайта на домене |
| Android RN | `myTaskBet/` заморожен; Play позже по желанию |

Подробности API/дня: `docs/DEV.md`.
