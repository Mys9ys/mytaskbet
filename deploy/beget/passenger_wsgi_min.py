# Минимальный тест Passenger (без FastAPI).
# Временно: cp deploy/beget/passenger_wsgi_min.py passenger_wsgi.py
# Открой https://mytaskbet.ru/health — должно быть: passenger works

def application(environ, start_response):
    path = environ.get("PATH_INFO", "")
    body = ("passenger works path=%s\n" % path).encode("utf-8")
    start_response(
        "200 OK",
        [("Content-Type", "text/plain; charset=utf-8"), ("Content-Length", str(len(body)))],
    )
    return [body]
