FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# SQLite file lives in /data so it survives container recreate if volume-mounted
RUN mkdir -p /data
ENV DATABASE_URL=sqlite:////data/taskbet.db \
    JWT_SECRET_KEY=change-me-in-production \
    DEV_BOOTSTRAP_ADMIN=1

EXPOSE 8000

CMD ["uvicorn", "fastapi_app.main:app", "--host", "0.0.0.0", "--port", "8000"]
