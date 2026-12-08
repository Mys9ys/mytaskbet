import json
from datetime import timedelta
from secrets import token_urlsafe

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from fastapi_app.database.database import get_db
from fastapi_app.models.user import User
from fastapi_app.utils.oauth_flow import build_authorize_url, exchange_code, fetch_profile
from fastapi_app.utils.oauth_settings import (
    app_redirect_scheme,
    get_provider_keys,
    list_configured_providers,
    web_redirect_url,
)
from fastapi_app.utils.pkce import generate_pkce_pair
from fastapi_app.utils.security import create_access_token, get_password_hash

router = APIRouter()

_oauth_states: dict[str, str] = {}


def _ensure_unique_username(db: Session, base: str) -> str:
    base = "".join(c for c in base if c.isalnum()) or "user"
    base = base[:24]
    candidate = base
    n = 0
    while db.query(User).filter(User.username == candidate).first():
        n += 1
        candidate = f"{base}{n}"[:32]
    return candidate


@router.get("/oauth/providers")
def oauth_providers():
    return {"providers": list_configured_providers()}


@router.get("/oauth/{provider}/start")
def oauth_start(
    provider: str,
    client: str = Query("app", description="app | web — куда вернуть JWT"),
):
    provider = provider.lower()
    keys = get_provider_keys(provider)
    if not keys:
        raise HTTPException(
            status_code=503,
            detail=f"OAuth «{provider}» не настроен (нет ключей в backend/.env)",
        )
    state = token_urlsafe(24)
    payload: dict[str, str] = {
        "provider": provider,
        "client": "web" if client.lower() == "web" else "app",
    }
    pkce_challenge = None
    if provider == "vk":
        verifier, challenge = generate_pkce_pair()
        payload["code_verifier"] = verifier
        pkce_challenge = challenge
    _oauth_states[state] = json.dumps(payload)
    url = build_authorize_url(provider, keys, state, pkce_challenge=pkce_challenge)
    return RedirectResponse(url)


def _client_return_url(stored: dict) -> str:
    if stored.get("client") == "web":
        return web_redirect_url()
    return app_redirect_scheme()


def _parse_vk_payload(payload: str | None) -> dict:
    """VK ID sometimes returns ?payload=<json> instead of flat query params."""
    if not payload:
        return {}
    try:
        data = json.loads(payload)
        return data if isinstance(data, dict) else {}
    except json.JSONDecodeError:
        try:
            from urllib.parse import unquote

            data = json.loads(unquote(payload))
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}


async def _oauth_callback_impl(
    provider: str,
    *,
    code: str | None,
    state: str | None,
    device_id: str | None,
    error: str | None,
    payload: str | None,
    db: Session,
):
    provider = provider.lower()
    return_url = app_redirect_scheme()

    packed = _parse_vk_payload(payload)
    if packed:
        code = code or packed.get("code")
        state = state or packed.get("state")
        device_id = device_id or packed.get("device_id")
        error = error or packed.get("error")

    if error:
        return RedirectResponse(f"{return_url}?error={error}")
    raw = _oauth_states.pop(state, None) if state else None
    if not code or not state or not raw:
        return RedirectResponse(f"{return_url}?error=invalid_state")
    try:
        stored = json.loads(raw)
    except json.JSONDecodeError:
        return RedirectResponse(f"{return_url}?error=invalid_state")
    return_url = _client_return_url(stored)
    if stored.get("provider") != provider:
        return RedirectResponse(f"{return_url}?error=invalid_state")

    keys = get_provider_keys(provider)
    if not keys:
        return RedirectResponse(f"{return_url}?error=provider_not_configured")

    try:
        token_payload = await exchange_code(
            provider,
            keys,
            code,
            code_verifier=stored.get("code_verifier"),
            device_id=device_id,
            state=state,
        )
        profile = await fetch_profile(provider, token_payload)
    except Exception:
        return RedirectResponse(f"{return_url}?error=token_exchange_failed")

    sub = profile["sub"]
    user = (
        db.query(User)
        .filter(User.oauth_provider == provider, User.oauth_sub == sub)
        .first()
    )
    if not user:
        email = profile["email"]
        if db.query(User).filter(User.email == email).first():
            email = f"{provider}_{sub}@oauth.mytaskbet.local"
        username = _ensure_unique_username(db, profile["username_hint"])
        user = User(
            username=username,
            email=email,
            hashed_password=get_password_hash(token_urlsafe(32)),
            oauth_provider=provider,
            oauth_sub=sub,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    access_token = create_access_token(
        data={"sub": user.username},
        expires_delta=timedelta(minutes=30),
    )
    return RedirectResponse(f"{return_url}?token={access_token}")


@router.get("/vk/callback")
async def oauth_vk_callback_short(
    code: str | None = Query(None),
    state: str | None = Query(None),
    device_id: str | None = Query(None),
    error: str | None = Query(None),
    payload: str | None = Query(None),
    db: Session = Depends(get_db),
):
    """Trusted Redirect from VK app registration (without /oauth/ in path)."""
    return await _oauth_callback_impl(
        "vk",
        code=code,
        state=state,
        device_id=device_id,
        error=error,
        payload=payload,
        db=db,
    )


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str,
    code: str | None = Query(None),
    state: str | None = Query(None),
    device_id: str | None = Query(None),
    error: str | None = Query(None),
    payload: str | None = Query(None),
    db: Session = Depends(get_db),
):
    return await _oauth_callback_impl(
        provider,
        code=code,
        state=state,
        device_id=device_id,
        error=error,
        payload=payload,
        db=db,
    )
