"""Shared OAuth state for multi-worker Passenger (not in-memory)."""
from __future__ import annotations

import json
import os
import time
from pathlib import Path
from typing import Optional

_TTL_SEC = 600


def _path() -> Path:
    raw = os.getenv("OAUTH_STATE_FILE", "").strip()
    if raw:
        return Path(raw)
    here = Path(__file__).resolve()
    # .../public_html/fastapi_app/utils/this.py -> public_html/tmp
    site_tmp = here.parents[2] / "tmp" / "oauth_states.json"
    for candidate in (
        Path.cwd() / "tmp" / "oauth_states.json",
        site_tmp,
        Path("/tmp/mytaskbet_oauth_states.json"),
    ):
        try:
            candidate.parent.mkdir(parents=True, exist_ok=True)
            return candidate
        except OSError:
            continue
    return Path("/tmp/mytaskbet_oauth_states.json")


def _load(path: Path) -> dict:
    try:
        if not path.is_file():
            return {}
        data = json.loads(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _save(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data), encoding="utf-8")
    tmp.replace(path)


def put_state(state: str, payload_json: str) -> None:
    path = _path()
    data = _load(path)
    now = time.time()
    data = {
        k: v
        for k, v in data.items()
        if isinstance(v, dict) and now - float(v.get("ts", 0)) < _TTL_SEC
    }
    data[state] = {"ts": now, "payload": payload_json}
    _save(path, data)


def pop_state(state: str) -> Optional[str]:
    path = _path()
    data = _load(path)
    now = time.time()
    entry = data.pop(state, None)
    data = {
        k: v
        for k, v in data.items()
        if isinstance(v, dict) and now - float(v.get("ts", 0)) < _TTL_SEC
    }
    try:
        _save(path, data)
    except OSError:
        pass
    if not isinstance(entry, dict):
        return None
    if now - float(entry.get("ts", 0)) >= _TTL_SEC:
        return None
    payload = entry.get("payload")
    return payload if isinstance(payload, str) else None
