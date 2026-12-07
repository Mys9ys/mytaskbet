import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from fastapi_app.api import auth, tasks, bank, rankings
from fastapi_app.database.bootstrap import bootstrap_schema


@asynccontextmanager
async def lifespan(app: FastAPI):
    bootstrap_schema()
    yield


app = FastAPI(
    title="myTaskBet API",
    description="Backend for myTaskBet mobile application",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(bank.router, prefix="/api/bank", tags=["bank"])
app.include_router(rankings.router, prefix="/api/rankings", tags=["rankings"])


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


def _static_dir() -> Optional[Path]:
    raw = os.getenv("STATIC_DIR", "").strip()
    if not raw:
        return None
    path = Path(raw)
    return path if path.is_dir() else None


_static = _static_dir()
if _static is not None:
    assets = _static / "assets"
    if assets.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets)), name="assets")

    @app.get("/")
    async def spa_index():
        return FileResponse(_static / "index.html")

    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        # API / health / docs уже зарегистрированы выше
        candidate = _static / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_static / "index.html")
else:

    @app.get("/")
    async def root():
        return {"message": "Welcome to myTaskBet API"}
