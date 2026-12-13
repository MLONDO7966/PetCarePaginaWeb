"""Validaciones del lado del servidor. Los mensajes están en español para mostrarse tal cual en la interfaz."""
import re
import unicodedata


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, fields: dict | None = None):
        super().__init__(message)
        self.status, self.code, self.message, self.fields = status, code, message, fields or {}


EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
PHONE_RE = re.compile(r"^3\d{9}$")


def normalize(text: str) -> str:
    """Minúsculas y sin tildes, para búsquedas tolerantes ('peluqueria' encuentra 'Peluquería')."""
    nfd = unicodedata.normalize("NFD", text or "")
    return "".join(c for c in nfd if unicodedata.category(c) != "Mn").lower()


class Validator:
    def __init__(self):
        self.errors: dict[str, str] = {}

    def text(self, field, value, msg, min_len=1, max_len=100, required=True):
        v = re.sub(r"\s+", " ", str(value)).strip() if value is not None else ""
        if not v and not required:
            return ""
        if len(v) < min_len or len(v) > max_len:
            self.errors[field] = msg
            return ""
        return v

    def note(self, field, value, max_len=300):
        v = str(value).strip() if value is not None else ""
        if len(v) > max_len:
            self.errors[field] = f"Máximo {max_len} caracteres"
            return ""
        return v

    def email(self, value):
        v = str(value or "").strip().lower()
        if not EMAIL_RE.match(v) or len(v) > 120:
            self.errors["email"] = "Escribe un correo válido, por ejemplo laura@gmail.com"
            return ""
        return v

    def phone(self, value):
        v = re.sub(r"[\s-]", "", str(value or ""))
        if not PHONE_RE.match(v):
            self.errors["phone"] = "Escribe un celular de 10 dígitos que empiece por 3"
            return ""
        return v

    def password(self, value):
        v = str(value or "")
        if len(v) < 8 or len(v) > 100 or not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            self.errors["password"] = "Usa mínimo 8 caracteres, con letras y números"
        return v

    def choice(self, field, value, options, msg):
        if value not in options:
            self.errors[field] = msg
            return None
        return value

    def number(self, field, value, lo, hi, msg, required=False, integer=True):
        if value in (None, ""):
            if required:
                self.errors[field] = msg
            return None
        try:
            n = int(value) if integer else float(value)
        except (TypeError, ValueError):
            self.errors[field] = msg
            return None
        if n < lo or n > hi:
            self.errors[field] = msg
            return None
        return n

    def done(self):
        if self.errors:
            raise ApiError(422, "validation", "Revisa los campos marcados.", self.errors)
