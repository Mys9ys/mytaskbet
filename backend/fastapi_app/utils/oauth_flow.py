import json
import os
import secrets
from typing import Any
from urllib.parse import urlencode

import httpx

from fastapi_app.utils.oauth_settings import ProviderKeys, public_api_base


def oauth_redirect_uri(provider: str) -> str:
    # VK cabinet trusted URL (registered without "/oauth" segment):
    #   https://mytaskbet.ru/api/auth/vk/callback
    if provider == "vk":
        return f"{public_api_base()}/api/auth/vk/callback"
    return f"{public_api_base()}/api/auth/oauth/{provider}/callback"


def _vk_use_legacy() -> bool:
    return os.getenv("VK_LEGACY_OAUTH", "").lower() in ("1", "true", "yes")


def build_authorize_url(
    provider: str,
    keys: ProviderKeys,
    state: str,
    *,
    pkce_challenge: str | None = None,
) -> str:
    redirect = oauth_redirect_uri(provider)
    if provider == "vk":
        if _vk_use_legacy():
            q = urlencode(
                {
                    "client_id": keys.client_id,
                    "display": "mobile",
                    "redirect_uri": redirect,
                    "scope": "email",
                    "response_type": "code",
                    "state": state,
                    "v": "5.131",
                }
            )
            return f"https://oauth.vk.com/authorize?{q}"
        if not pkce_challenge:
            raise ValueError("VK ID requires PKCE")
        q = urlencode(
            {
                "response_type": "code",
                "client_id": keys.client_id,
                "redirect_uri": redirect,
                "state": state,
                "code_challenge": pkce_challenge,
                "code_challenge_method": "S256",
                "scope": "email",
            }
        )
        return f"https://id.vk.ru/authorize?{q}"
    if provider == "google":
        q = urlencode(
            {
                "client_id": keys.client_id,
                "redirect_uri": redirect,
                "response_type": "code",
                "scope": "openid email profile",
                "state": state,
                "access_type": "online",
                "prompt": "select_account",
            }
        )
        return f"https://accounts.google.com/o/oauth2/v2/auth?{q}"
    if provider == "yandex":
        q = urlencode(
            {
                "response_type": "code",
                "client_id": keys.client_id,
                "redirect_uri": redirect,
                "state": state,
            }
        )
        return f"https://oauth.yandex.ru/authorize?{q}"
    raise ValueError("unknown provider")


async def exchange_code(
    provider: str,
    keys: ProviderKeys,
    code: str,
    *,
    code_verifier: str | None = None,
    device_id: str | None = None,
    state: str | None = None,
) -> dict[str, Any]:
    redirect = oauth_redirect_uri(provider)
    async with httpx.AsyncClient(timeout=20.0) as client:
        if provider == "vk":
            if _vk_use_legacy():
                r = await client.get(
                    "https://oauth.vk.com/access_token",
                    params={
                        "client_id": keys.client_id,
                        "client_secret": keys.client_secret,
                        "redirect_uri": redirect,
                        "code": code,
                    },
                )
                r.raise_for_status()
                return r.json()
            if not code_verifier or not device_id:
                raise ValueError("VK ID exchange requires code_verifier and device_id")
            # Docs: id.vk.ru/oauth2/auth without service_token; client_secret optional for confidential apps
            data = {
                "grant_type": "authorization_code",
                "code_verifier": code_verifier,
                "redirect_uri": redirect,
                "code": code,
                "client_id": keys.client_id,
                "device_id": device_id,
            }
            if state:
                data["state"] = state
            if keys.client_secret:
                data["client_secret"] = keys.client_secret
            r = await client.post(
                "https://id.vk.ru/oauth2/auth",
                data=data,
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            if r.status_code >= 400:
                raise RuntimeError(f"VK token exchange {r.status_code}: {r.text[:500]}")
            return r.json()
        if provider == "google":
            r = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "code": code,
                    "client_id": keys.client_id,
                    "client_secret": keys.client_secret,
                    "redirect_uri": redirect,
                    "grant_type": "authorization_code",
                },
            )
            r.raise_for_status()
            return r.json()
        if provider == "yandex":
            r = await client.post(
                "https://oauth.yandex.ru/token",
                data={
                    "code": code,
                    "client_id": keys.client_id,
                    "client_secret": keys.client_secret,
                    "grant_type": "authorization_code",
                    "redirect_uri": redirect,
                },
            )
            r.raise_for_status()
            return r.json()
    raise ValueError("unknown provider")


async def fetch_profile(provider: str, token_payload: dict[str, Any]) -> dict[str, str]:
    async with httpx.AsyncClient(timeout=20.0) as client:
        if provider == "vk":
            access = token_payload["access_token"]
            user_id = str(token_payload.get("user_id") or token_payload.get("userId") or "")
            if not user_id and "id_token" in token_payload:
                # JWT payload optional — fallback sub from access user_info
                user_id = str(token_payload.get("sub", ""))
            email = token_payload.get("email") or f"vk_{user_id or 'user'}@oauth.mytaskbet.local"
            name = f"vk{user_id}" if user_id else "vkuser"
            if user_id:
                try:
                    r = await client.get(
                        "https://api.vk.com/method/users.get",
                        params={
                            "user_ids": user_id,
                            "access_token": access,
                            "v": "5.131",
                        },
                    )
                    data = r.json()
                    if data.get("response"):
                        uid = data["response"][0].get("id", user_id)
                        name = f"vk{uid}"
                except Exception:
                    pass
            return {
                "sub": user_id or secrets.token_hex(8),
                "email": email,
                "username_hint": name[:32],
            }

        if provider == "google":
            access = token_payload["access_token"]
            r = await client.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {access}"},
            )
            r.raise_for_status()
            info = r.json()
            sub = str(info["sub"])
            email = info.get("email") or f"google_{sub}@oauth.mytaskbet.local"
            hint = (info.get("given_name") or "google") + sub[:6]
            return {"sub": sub, "email": email, "username_hint": "".join(c for c in hint if c.isalnum())[:32]}

        if provider == "yandex":
            access = token_payload["access_token"]
            r = await client.get(
                "https://login.yandex.ru/info",
                params={"format": "json"},
                headers={"Authorization": f"OAuth {access}"},
            )
            r.raise_for_status()
            info = r.json()
            sub = str(info.get("id") or info.get("client_id") or secrets.token_hex(8))
            email = info.get("default_email") or f"yandex_{sub}@oauth.mytaskbet.local"
            login = info.get("login") or f"ya{sub}"
            return {"sub": sub, "email": email, "username_hint": "".join(c for c in login if c.isalnum())[:32]}

    raise ValueError("unknown provider")
