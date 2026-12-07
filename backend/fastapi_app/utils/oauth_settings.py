import os
from dataclasses import dataclass
from typing import Optional

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class ProviderKeys:
    client_id: str
    client_secret: str


def public_api_base() -> str:
    """Base URL reachable from the phone/emulator browser (adb reverse → 127.0.0.1)."""
    return os.getenv("OAUTH_PUBLIC_BASE_URL", "http://127.0.0.1:8000").rstrip("/")


def app_redirect_scheme() -> str:
    return os.getenv("OAUTH_APP_REDIRECT", "mytaskbet://auth")


def web_redirect_url() -> str:
    """Where browser OAuth returns after VK (site / future mini-app shell)."""
    return os.getenv(
        "OAUTH_WEB_REDIRECT",
        "http://127.0.0.1:5173/oauth/callback",
    ).rstrip("/")


def get_provider_keys(provider: str) -> Optional[ProviderKeys]:
    p = provider.lower()
    if p == "vk":
        cid, sec = os.getenv("VK_CLIENT_ID"), os.getenv("VK_CLIENT_SECRET")
    elif p == "google":
        cid, sec = os.getenv("GOOGLE_CLIENT_ID"), os.getenv("GOOGLE_CLIENT_SECRET")
    elif p == "yandex":
        cid, sec = os.getenv("YANDEX_CLIENT_ID"), os.getenv("YANDEX_CLIENT_SECRET")
    else:
        return None
    if cid and sec:
        return ProviderKeys(client_id=cid, client_secret=sec)
    return None


def list_configured_providers() -> list[str]:
    out: list[str] = []
    for name in ("vk", "google", "yandex"):
        if get_provider_keys(name):
            out.append(name)
    return out
