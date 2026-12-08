# Вход через ВКонтакте (VK ID)

Один VK-аккаунт → один пользователь (`oauth_provider=vk` + `oauth_sub`). Используем **новый VK ID** (`id.vk.ru` + PKCE), не legacy `oauth.vk.com`.

## 1. Приложение VK

1. https://id.vk.com/about/business/go → создать **Web-приложение**.
2. Базовый домен: `mytaskbet.ru`.
3. Trusted Redirect URL (как в кабинете VK — **без** лишнего `/oauth`):

```text
https://mytaskbet.ru/api/auth/vk/callback
http://127.0.0.1:8000/api/auth/vk/callback
```

4. Скопируй **ID** и **Защищённый ключ**.

## 2. `backend/.env`

```env
VK_CLIENT_ID=ваш_id
VK_CLIENT_SECRET=ваш_ключ
OAUTH_PUBLIC_BASE_URL=http://127.0.0.1:8000
OAUTH_WEB_REDIRECT=http://127.0.0.1:5174/oauth/callback
```

На бою:

```env
OAUTH_PUBLIC_BASE_URL=https://mytaskbet.ru
OAUTH_WEB_REDIRECT=https://mytaskbet.ru/oauth/callback
```

Перезапусти API (локально) или `touch tmp/restart.txt` на Beget.

## 3. Сайт

1. http://127.0.0.1:5174/login — **Войти через ВКонтакте**
2. Старт: `/api/auth/oauth/vk/start?client=web` → VK → callback API → JWT на `/oauth/callback`
3. Проверка ключей: http://127.0.0.1:8000/api/auth/oauth/providers → `{"providers":["vk"]}`

RN (если снова понадобится): `client=app` → `mytaskbet://auth?token=…`.
