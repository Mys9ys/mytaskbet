# Минимальный тест Passenger на PBS Python (не venv).
def application(environ, start_response):
    import sys

    body = (
        "passenger works\n"
        "executable=%s\n"
        "prefix=%s\n"
        "path=%s\n" % (sys.executable, sys.prefix, environ.get("PATH_INFO", ""))
    ).encode("utf-8")
    start_response(
        "200 OK",
        [("Content-Type", "text/plain; charset=utf-8"), ("Content-Length", str(len(body)))],
    )
    return [body]
