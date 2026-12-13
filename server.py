"""Servidor HTTP de PetCare: API JSON en /api y archivos estáticos del frontend.

Solo usa la librería estándar de Python (http.server + sqlite3), por lo que no requiere instalación.
"""
import json
import mimetypes
import os
import re
import time
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from . import db as dbm
from . import security
from . import services as svc
from .validators import ApiError

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.join(ROOT, "frontend")
COOKIE = "petcare_session"
MAX_BODY = 64 * 1024

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Content-Security-Policy": ("default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                                "font-src https://fonts.gstatic.com; img-src 'self' data:; script-src 'self'; "
                                "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"),
}


def _routes():
    """(método, patrón, rol requerido, función). rol: None = público, 'any' = cualquier sesión."""
    def R(method, pattern, role, fn):
        return (method, re.compile("^" + pattern + "$"), role, fn)
    return [
        R("POST", r"/api/auth/register", None, "register"),
        R("POST", r"/api/auth/login", None, "login"),
        R("POST", r"/api/auth/logout", None, "logout"),
        R("GET", r"/api/auth/me", None, "me"),
        R("GET", r"/api/meta", None, "meta"),
        R("GET", r"/api/providers", None, "providers"),
        R("GET", r"/api/providers/(\d+)", None, "provider_detail"),
        R("GET", r"/api/providers/(\d+)/days", None, "provider_days"),
        R("GET", r"/api/providers/(\d+)/availability", None, "provider_availability"),
        R("GET", r"/api/pets", "owner", "pets_list"),
        R("POST", r"/api/pets", "owner", "pets_create"),
        R("PUT", r"/api/pets/(\d+)", "owner", "pets_update"),
        R("DELETE", r"/api/pets/(\d+)", "owner", "pets_delete"),
        R("GET", r"/api/requests", "any", "requests_list"),
        R("POST", r"/api/requests", "owner", "requests_create"),
        R("POST", r"/api/requests/seen", "owner", "requests_seen"),
        R("GET", r"/api/requests/(\d+)", "any", "requests_get"),
        R("POST", r"/api/requests/(\d+)/cancel", "owner", "requests_cancel"),
        R("POST", r"/api/requests/(\d+)/respond", "provider", "requests_respond"),
        R("GET", r"/api/provider/services", "provider", "own_services"),
        R("POST", r"/api/provider/services", "provider", "own_services_create"),
        R("PUT", r"/api/provider/services/(\d+)", "provider", "own_services_update"),
        R("GET", r"/api/provider/dashboard", "provider", "dashboard"),
        R("GET", r"/api/provider/report", "provider", "report"),
    ]


class Context:
    def __init__(self, conn, user, body, query, groups, token, ip):
        self.conn, self.user, self.body, self.query, self.groups, self.token, self.ip = conn, user, body, query, groups, token, ip


def make_handlers(limiter):
    def register(c):
        u = svc.register(c.conn, c.body)
        return 201, {"user": svc.public_user(u)}, svc.create_session(c.conn, u["id"])

    def login(c):
        key = f"{str(c.body.get('email') or '').lower()}|{c.ip}"
        if limiter.blocked(key):
            raise ApiError(429, "too_many", "Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.")
        try:
            u = svc.authenticate(c.conn, c.body)
        except ApiError:
            limiter.fail(key)
            raise
        limiter.reset(key)
        return 200, {"user": svc.public_user(u)}, svc.create_session(c.conn, u["id"])

    def logout(c):
        svc.destroy_session(c.conn, c.token)
        return 200, {"ok": True}, "CLEAR"

    def me(c):
        if not c.user:
            raise ApiError(401, "auth_required", "Inicia sesión para continuar.")
        return 200, {"user": svc.public_user(c.user), "notifications": svc.notification_count(c.conn, c.user)}

    return {
        "register": register, "login": login, "logout": logout, "me": me,
        "meta": lambda c: (200, {"categories": svc.CATEGORIES, "units": svc.UNITS, "reject_reasons": svc.REJECT_REASONS,
                                 "localities": sorted({r["locality"] for r in c.conn.execute("SELECT locality FROM providers")}),
                                 "free_cancel_hours": svc.FREE_CANCEL_HOURS}),
        "providers": lambda c: (200, {"providers": svc.list_providers(c.conn, c.query)}),
        "provider_detail": lambda c: (200, svc.provider_detail(c.conn, int(c.groups[0]))),
        "provider_days": lambda c: (200, {"days": svc.week_days(c.conn, int(c.groups[0]))}),
        "provider_availability": lambda c: (200, svc.availability(c.conn, int(c.groups[0]), (c.query.get("date") or [""])[0])),
        "pets_list": lambda c: (200, {"pets": svc.list_pets(c.conn, c.user)}),
        "pets_create": lambda c: (201, {"pet": svc.create_pet(c.conn, c.user, c.body)}),
        "pets_update": lambda c: (200, {"pet": svc.update_pet(c.conn, c.user, int(c.groups[0]), c.body)}),
        "pets_delete": lambda c: (svc.delete_pet(c.conn, c.user, int(c.groups[0])) or (200, {"ok": True})),
        "requests_list": lambda c: (200, {"requests": svc.list_requests(c.conn, c.user, c.query)}),
        "requests_create": lambda c: (201, {"request": svc.create_request(c.conn, c.user, c.body)}),
        "requests_seen": lambda c: (svc.mark_seen(c.conn, c.user) or (200, {"ok": True})),
        "requests_get": lambda c: (200, {"request": svc.request_dict(c.conn, svc.get_request(c.conn, c.user, int(c.groups[0])), c.user["role"])}),
        "requests_cancel": lambda c: (200, {"request": svc.cancel_request(c.conn, c.user, int(c.groups[0]))}),
        "requests_respond": lambda c: (200, {"request": svc.respond_request(c.conn, c.user, int(c.groups[0]), c.body)}),
        "own_services": lambda c: (200, svc.list_own_services(c.conn, c.user)),
        "own_services_create": lambda c: (201, {"service": svc.create_service(c.conn, c.user, c.body)}),
        "own_services_update": lambda c: (200, {"service": svc.update_service(c.conn, c.user, int(c.groups[0]), c.body)}),
        "dashboard": lambda c: (200, svc.provider_dashboard(c.conn, c.user)),
        "report": lambda c: (200, svc.provider_report(c.conn, c.user, c.query)),
    }


def build_server(host: str, port: int, db_path: str, quiet: bool = False) -> ThreadingHTTPServer:
    dbm.init_db(db_path)
    limiter = security.LoginLimiter()
    handlers = make_handlers(limiter)
    routes = _routes()

    class Handler(BaseHTTPRequestHandler):
        server_version = "PetCare/1.0"
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt, *args):
            if not quiet:
                super().log_message(fmt, *args)

        # ---------------------------------------------------------- helpers
        def _send(self, status, payload=None, raw=None, ctype="application/json; charset=utf-8", extra=None, cache="no-store"):
            body = raw if raw is not None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", cache)
            for k, v in SECURITY_HEADERS.items():
                self.send_header(k, v)
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def _cookie_token(self):
            raw = self.headers.get("Cookie")
            if not raw:
                return None
            c = SimpleCookie()
            try:
                c.load(raw)
            except Exception:
                return None
            return c[COOKIE].value if COOKIE in c else None

        def _set_cookie(self, token):
            if token == "CLEAR":
                return {"Set-Cookie": f"{COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"}
            return {"Set-Cookie": f"{COOKIE}={token}; Path=/; Max-Age={security.SESSION_DAYS * 86400}; HttpOnly; SameSite=Lax"}

        # ---------------------------------------------------------- API
        def _api(self, parsed):
            for method, pattern, role, name in routes:
                m = pattern.match(parsed.path)
                if not m:
                    continue
                if method != self.command:
                    continue
                return self._run_api(parsed, m.groups(), role, name)
            allowed = [r[0] for r in routes if r[1].match(parsed.path)]
            if allowed:
                return self._send(405, {"error": {"code": "method_not_allowed", "message": "Método no permitido."}})
            return self._send(404, {"error": {"code": "not_found", "message": "Recurso no encontrado."}})

        def _run_api(self, parsed, groups, role, name):
            conn = None
            try:
                body = {}
                if self.command in ("POST", "PUT", "DELETE"):
                    # Defensa CSRF: solo JSON y, si el navegador envía Origin, debe ser el mismo sitio.
                    origin = self.headers.get("Origin")
                    if origin and urlparse(origin).netloc != self.headers.get("Host"):
                        raise ApiError(403, "bad_origin", "Origen no permitido.")
                    if self.raw_body:
                        if "application/json" not in (self.headers.get("Content-Type") or ""):
                            raise ApiError(415, "bad_type", "Se esperaba JSON.")
                        try:
                            body = json.loads(self.raw_body.decode("utf-8"))
                        except (ValueError, UnicodeDecodeError):
                            raise ApiError(400, "bad_json", "El cuerpo no es un JSON válido.")
                        if not isinstance(body, dict):
                            raise ApiError(400, "bad_json", "El cuerpo debe ser un objeto JSON.")
                conn = dbm.connect(db_path)
                token = self._cookie_token()
                user = svc.user_from_token(conn, token)
                if role == "any":
                    if not user:
                        raise ApiError(401, "auth_required", "Inicia sesión para continuar.")
                elif role:
                    svc.require_role(user, role)
                ctx = Context(conn, user, body, parse_qs(parsed.query), groups, token, self.client_address[0])
                result = handlers[name](ctx)
                status, payload = result[0], result[1]
                extra = self._set_cookie(result[2]) if len(result) > 2 else None
                self._send(status, payload, extra=extra)
            except ApiError as e:
                err = {"error": {"code": e.code, "message": e.message}}
                if e.fields:
                    err["error"]["fields"] = e.fields
                self._send(e.status, err)
            except Exception as e:  # error inesperado: no se filtran detalles al cliente
                if not quiet:
                    import traceback
                    traceback.print_exc()
                self._send(500, {"error": {"code": "server_error", "message": "Ocurrió un error inesperado. Inténtalo de nuevo."}})
            finally:
                if conn:
                    conn.close()

        # ---------------------------------------------------------- estáticos
        def _static(self, parsed):
            rel = parsed.path.lstrip("/") or "index.html"
            full = os.path.realpath(os.path.join(FRONTEND, rel))
            if not full.startswith(os.path.realpath(FRONTEND) + os.sep):  # evita ../ (path traversal)
                return self._send(404, {"error": {"code": "not_found", "message": "No encontrado."}})
            if os.path.isdir(full):
                full = os.path.join(full, "index.html")
            if not os.path.isfile(full):
                return self._send(404, raw="<h1>404</h1><p>Página no encontrada. <a href='/'>Volver al inicio</a></p>".encode(),
                                  ctype="text/html; charset=utf-8")
            ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
                ctype += "; charset=utf-8"
            with open(full, "rb") as f:
                self._send(200, raw=f.read(), ctype=ctype, cache="no-cache")

        def _drain_body(self):
            """Lee siempre el cuerpo antes de responder: si queda sin leer, la conexión keep-alive
            se corrompe y el servidor interpreta el cuerpo como la siguiente petición (D-02)."""
            try:
                length = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                length = 0
            if length > MAX_BODY:
                self.close_connection = True  # no se descarta un cuerpo enorme: se cierra la conexión
                self.raw_body, self.too_large = b"", True
            else:
                self.raw_body, self.too_large = (self.rfile.read(length) if length > 0 else b""), False

        def _dispatch(self):
            self._drain_body()
            if self.too_large:
                return self._send(413, {"error": {"code": "too_large", "message": "La solicitud es demasiado grande."}})
            parsed = urlparse(self.path)
            if parsed.path.startswith("/api/"):
                return self._api(parsed)
            if self.command in ("GET", "HEAD"):
                return self._static(parsed)
            return self._send(405, {"error": {"code": "method_not_allowed", "message": "Método no permitido."}})

        do_GET = do_POST = do_PUT = do_DELETE = do_HEAD = _dispatch

    ThreadingHTTPServer.daemon_threads = True
    return ThreadingHTTPServer((host, port), Handler)
