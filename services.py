"""Lógica de negocio de PetCare. Cada función corresponde a un requisito (RF) del ERS."""
import re
import sqlite3
from datetime import datetime, timedelta

from . import db as dbm
from . import security
from .validators import ApiError, Validator, normalize

CATEGORIES = {"vet": "Veterinaria", "pel": "Peluquería", "pas": "Paseo", "cui": "Cuidado temporal"}
UNITS = ["por servicio", "por consulta", "por dosis", "por hora", "por día", "por noche"]
REJECT_REASONS = ["Sin disponibilidad en ese horario", "Servicio no disponible", "Datos de la mascota incompletos", "Otro motivo"]
WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]
MAX_DAYS_AHEAD = 30
FREE_CANCEL_HOURS = 4


# ------------------------------------------------------------------ utilidades
def date_label(date_str: str) -> str:
    today = dbm.now().date()
    d = datetime.strptime(date_str, "%Y-%m-%d").date()
    if d == today:
        return "Hoy"
    if d == today + timedelta(days=1):
        return "Mañana"
    return f"{WEEKDAYS[d.weekday()]} {d.day}"


def public_user(u) -> dict:
    return {"id": u["id"], "role": u["role"], "name": u["name"], "email": u["email"], "phone": u["phone"]}


def request_code(rid: int) -> str:
    return f"SOL-{1000 + rid}"


def require_role(user, role):
    if not user:
        raise ApiError(401, "auth_required", "Inicia sesión para continuar.")
    if user["role"] != role:
        raise ApiError(403, "forbidden", "Tu tipo de cuenta no tiene acceso a esta función.")


# ------------------------------------------------------------------ RF-01 / RF-02
def register(conn, body, limiter_key=None):
    v = Validator()
    role = v.choice("role", body.get("role"), ("owner", "provider"), "Elige cómo usarás PetCare")
    name = v.text("name", body.get("name"), "Escribe tu nombre", 2, 80)
    email = v.email(body.get("email"))
    phone = v.phone(body.get("phone"))
    password = v.password(body.get("password"))
    if body.get("consent") is not True:
        v.errors["consent"] = "Debes aceptar para continuar"
    biz = {}
    if role == "provider":
        biz["name"] = v.text("business_name", body.get("business_name"), "Escribe el nombre de tu negocio", 2, 80)
        biz["category"] = v.choice("category", body.get("category"), tuple(CATEGORIES), "Elige una categoría")
        biz["locality"] = v.text("locality", body.get("locality"), "Escribe tu localidad o barrio", 2, 60)
    v.done()
    if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
        raise ApiError(409, "duplicate", "Ya existe una cuenta con este correo.", {"email": "Ya existe una cuenta con este correo. Inicia sesión."})
    h, s = security.hash_password(password)
    t = dbm.iso(dbm.now())
    cur = conn.execute("INSERT INTO users(role,name,email,phone,password_hash,salt,consent_at,created_at) VALUES (?,?,?,?,?,?,?,?)",
                       (role, name, email, phone, h, s, t, t))
    uid = cur.lastrowid
    if role == "provider":
        conn.execute("INSERT INTO providers(user_id,name,category,locality,distance_km) VALUES (?,?,?,?,?)",
                     (uid, biz["name"], biz["category"], biz["locality"], 5.0))
    conn.commit()
    return conn.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()


def authenticate(conn, body):
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "")
    u = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    # Mismo mensaje para correo inexistente y contraseña incorrecta (no revela qué cuentas existen).
    if not u or not security.verify_password(password, u["password_hash"], u["salt"]):
        raise ApiError(401, "bad_credentials", "Correo o contraseña incorrectos.")
    return u


def create_session(conn, user_id):
    token = security.new_token()
    now = dbm.now()
    conn.execute("INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES (?,?,?,?)",
                 (security.token_digest(token), user_id, dbm.iso(now), dbm.iso(now + timedelta(days=security.SESSION_DAYS))))
    conn.commit()
    return token


def user_from_token(conn, token):
    if not token:
        return None
    return conn.execute(
        "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?",
        (security.token_digest(token), dbm.iso(dbm.now()))).fetchone()


def destroy_session(conn, token):
    if token:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (security.token_digest(token),))
        conn.commit()


# ------------------------------------------------------------------ RF-03 mascotas
def pet_dict(p) -> dict:
    return {"id": p["id"], "name": p["name"], "species": p["species"], "breed": p["breed"] or "", "age_years": p["age_years"],
            "weight_kg": p["weight_kg"], "care_notes": p["care_notes"] or ""}


def _pet_fields(body):
    v = Validator()
    data = {
        "name": v.text("name", body.get("name"), "Escribe el nombre de tu mascota", 1, 40),
        "species": v.choice("species", body.get("species"), ("Perro", "Gato", "Otra"), "Elige la especie"),
        "breed": v.text("breed", body.get("breed"), "Máximo 40 caracteres", 0, 40, required=False),
        "age_years": v.number("age_years", body.get("age_years"), 0, 40, "La edad debe estar entre 0 y 40 años"),
        "weight_kg": v.number("weight_kg", body.get("weight_kg"), 0.1, 120, "El peso debe estar entre 0,1 y 120 kg", integer=False),
        "care_notes": v.note("care_notes", body.get("care_notes"), 300),
    }
    v.done()
    return data


def list_pets(conn, user):
    return [pet_dict(p) for p in conn.execute("SELECT * FROM pets WHERE owner_id = ? ORDER BY id", (user["id"],))]


def create_pet(conn, user, body):
    d = _pet_fields(body)
    cur = conn.execute("INSERT INTO pets(owner_id,name,species,breed,age_years,weight_kg,care_notes,created_at) VALUES (?,?,?,?,?,?,?,?)",
                       (user["id"], d["name"], d["species"], d["breed"], d["age_years"], d["weight_kg"], d["care_notes"], dbm.iso(dbm.now())))
    conn.commit()
    return pet_dict(conn.execute("SELECT * FROM pets WHERE id = ?", (cur.lastrowid,)).fetchone())


def _own_pet(conn, user, pet_id):
    p = conn.execute("SELECT * FROM pets WHERE id = ? AND owner_id = ?", (pet_id, user["id"])).fetchone()
    if not p:
        raise ApiError(404, "not_found", "No encontramos esa mascota.")
    return p


def update_pet(conn, user, pet_id, body):
    _own_pet(conn, user, pet_id)
    d = _pet_fields(body)
    conn.execute("UPDATE pets SET name=?,species=?,breed=?,age_years=?,weight_kg=?,care_notes=? WHERE id=?",
                 (d["name"], d["species"], d["breed"], d["age_years"], d["weight_kg"], d["care_notes"], pet_id))
    conn.commit()
    return pet_dict(conn.execute("SELECT * FROM pets WHERE id = ?", (pet_id,)).fetchone())


def delete_pet(conn, user, pet_id):
    _own_pet(conn, user, pet_id)
    active = conn.execute("SELECT COUNT(*) FROM requests WHERE pet_id = ? AND status IN ('pendiente','aceptada')", (pet_id,)).fetchone()[0]
    if active:
        raise ApiError(409, "pet_in_use", "Esta mascota tiene solicitudes activas. Cancélalas antes de eliminarla.")
    conn.execute("DELETE FROM pets WHERE id = ? AND NOT EXISTS (SELECT 1 FROM requests WHERE pet_id = ?)", (pet_id, pet_id))
    if conn.execute("SELECT 1 FROM pets WHERE id = ?", (pet_id,)).fetchone():
        raise ApiError(409, "pet_in_use", "Esta mascota tiene historial de solicitudes y no puede eliminarse.")
    conn.commit()


# ------------------------------------------------------------------ disponibilidad
def free_slots(conn, prov, date_str):
    """Horarios del proveedor para una fecha, indicando cuáles siguen libres."""
    try:
        d = datetime.strptime(date_str, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        raise ApiError(422, "validation", "Fecha inválida.", {"date": "Elige una fecha válida"})
    today = dbm.now().date()
    if d < today or d > today + timedelta(days=MAX_DAYS_AHEAD):
        raise ApiError(422, "validation", "Fecha fuera de rango.", {"date": f"Elige una fecha entre hoy y los próximos {MAX_DAYS_AHEAD} días"})
    open_days = {int(x) for x in prov["open_days"].split(",") if x}
    if d.isoweekday() not in open_days:
        return []
    taken = {r["time"] for r in conn.execute(
        "SELECT time FROM requests WHERE provider_id = ? AND date = ? AND status IN ('pendiente','aceptada')", (prov["id"], date_str))}
    now_hm = dbm.now().strftime("%H:%M")
    out = []
    for t in prov["slot_times"].split(","):
        past = d == today and t <= now_hm
        out.append({"time": t, "available": t not in taken and not past})
    return out


def _availability_map(conn, prov, days=7):
    today = dbm.now().date()
    res = {}
    for i in range(days):
        ds = (today + timedelta(days=i)).strftime("%Y-%m-%d")
        res[ds] = any(s["available"] for s in free_slots(conn, prov, ds))
    return res


# ------------------------------------------------------------------ RF-04 / RF-05 / RF-06
def money_from(conn, provider_id):
    r = conn.execute("SELECT MIN(price) m FROM services WHERE provider_id = ? AND visible = 1", (provider_id,)).fetchone()
    return r["m"]


def provider_summary(conn, p, avail=None):
    avail = avail if avail is not None else _availability_map(conn, p)
    nxt = next((d for d, ok in avail.items() if ok), None)
    svc = [s for s in conn.execute("SELECT * FROM services WHERE provider_id = ? AND visible = 1 ORDER BY id", (p["id"],))]
    cheapest = min(svc, key=lambda s: s["price"]) if svc else None
    return {"id": p["id"], "name": p["name"], "category": p["category"], "category_label": CATEGORIES[p["category"]],
            "locality": p["locality"], "distance_km": p["distance_km"], "rating": p["rating"], "review_count": p["review_count"],
            "verified": bool(p["verified"]), "service_names": [s["name"] for s in svc][:3],
            "min_price": cheapest["price"] if cheapest else None, "min_price_unit": cheapest["unit"] if cheapest else "",
            "next_available": {"date": nxt, "label": date_label(nxt)} if nxt else None,
            "available_dates": [d for d, ok in avail.items() if ok]}


def list_providers(conn, q):
    category = (q.get("category") or [""])[0]
    locality = (q.get("locality") or [""])[0]
    text = normalize((q.get("q") or [""])[0])
    availability = (q.get("available") or [""])[0]
    try:
        min_rating = float((q.get("min_rating") or ["0"])[0])
    except ValueError:
        min_rating = 0.0
    today = dbm.now().date()
    tomorrow = (today + timedelta(days=1)).strftime("%Y-%m-%d")
    today_s = today.strftime("%Y-%m-%d")
    out = []
    for p in conn.execute("SELECT * FROM providers ORDER BY distance_km, id"):
        if category and p["category"] != category:
            continue
        if locality and normalize(p["locality"]) != normalize(locality):
            continue
        if p["rating"] < min_rating:
            continue
        s = provider_summary(conn, p)
        if text:
            hay = normalize(" ".join([p["name"], p["locality"], CATEGORIES[p["category"]]] + s["service_names"]))
            if not all(w in hay for w in text.split()):
                continue
        if availability == "hoy" and today_s not in s["available_dates"]:
            continue
        if availability == "manana" and tomorrow not in s["available_dates"]:
            continue
        if availability == "semana" and not s["available_dates"]:
            continue
        out.append(s)
    return out


def service_dict(s) -> dict:
    return {"id": s["id"], "name": s["name"], "price": s["price"], "unit": s["unit"], "duration": s["duration"],
            "conditions": s["conditions"], "visible": bool(s["visible"])}


def provider_detail(conn, provider_id):
    p = conn.execute("SELECT * FROM providers WHERE id = ?", (provider_id,)).fetchone()
    if not p:
        raise ApiError(404, "not_found", "No encontramos ese proveedor.")
    d = provider_summary(conn, p)
    d.update({"description": p["description"], "address": p["address"], "hours_text": p["hours_text"], "conditions": p["conditions"],
              "services": [service_dict(s) for s in conn.execute("SELECT * FROM services WHERE provider_id = ? AND visible = 1 ORDER BY id", (p["id"],))],
              "reviews": [dict(r) for r in conn.execute("SELECT author, stars, comment FROM reviews WHERE provider_id = ? ORDER BY id", (p["id"],))]})
    return d


def availability(conn, provider_id, date_str):
    p = conn.execute("SELECT * FROM providers WHERE id = ?", (provider_id,)).fetchone()
    if not p:
        raise ApiError(404, "not_found", "No encontramos ese proveedor.")
    slots = free_slots(conn, p, date_str)  # valida la fecha antes de usarla (D-01)
    return {"date": date_str, "label": date_label(date_str), "slots": slots}


def week_days(conn, provider_id):
    p = conn.execute("SELECT * FROM providers WHERE id = ?", (provider_id,)).fetchone()
    if not p:
        raise ApiError(404, "not_found", "No encontramos ese proveedor.")
    today = dbm.now().date()
    out = []
    for i in range(14):
        d = today + timedelta(days=i)
        ds = d.strftime("%Y-%m-%d")
        slots = free_slots(conn, p, ds)
        out.append({"date": ds, "weekday": WEEKDAYS[d.weekday()] if i > 1 else ("Hoy" if i == 0 else "Mañana"),
                    "day": d.day, "month": d.strftime("%m"), "open": bool(slots), "free": sum(1 for s in slots if s["available"])})
    return out


# ------------------------------------------------------------------ RF-07 / RF-08 / RF-10 solicitudes
def request_dict(conn, r, viewer_role):
    prov = conn.execute("SELECT id,name,category,locality FROM providers WHERE id = ?", (r["provider_id"],)).fetchone()
    svc = conn.execute("SELECT name, price, unit FROM services WHERE id = ?", (r["service_id"],)).fetchone()
    pet = conn.execute("SELECT name, species, breed, age_years FROM pets WHERE id = ?", (r["pet_id"],)).fetchone()
    owner = conn.execute("SELECT name, phone FROM users WHERE id = ?", (r["owner_id"],)).fetchone()
    d = {"id": r["id"], "code": request_code(r["id"]), "status": r["status"], "date": r["date"], "date_label": date_label(r["date"]), "time": r["time"],
         "note": r["note"], "reject_reason": r["reject_reason"], "created_at": r["created_at"], "responded_at": r["responded_at"],
         "provider": {"id": prov["id"], "name": prov["name"], "locality": prov["locality"], "category": prov["category"]},
         "service": {"name": svc["name"], "price": svc["price"], "unit": svc["unit"]},
         "pet": {"name": pet["name"], "species": pet["species"], "breed": pet["breed"] or "", "age_years": pet["age_years"]},
         "can_cancel": r["status"] in ("pendiente", "aceptada")}
    if viewer_role == "provider":
        d["owner"] = {"name": owner["name"]}
        if r["status"] == "aceptada":
            d["owner"]["phone"] = owner["phone"]
    elif r["status"] == "aceptada":
        d["provider"]["phone"] = conn.execute("SELECT u.phone FROM users u JOIN providers p ON p.user_id = u.id WHERE p.id = ?", (r["provider_id"],)).fetchone()["phone"]
    return d


def create_request(conn, user, body):
    v = Validator()
    provider_id = v.number("provider_id", body.get("provider_id"), 1, 10**9, "Elige un proveedor", required=True)
    service_id = v.number("service_id", body.get("service_id"), 1, 10**9, "Elige un servicio", required=True)
    pet_id = v.number("pet_id", body.get("pet_id"), 1, 10**9, "Elige tu mascota", required=True)
    date_s = str(body.get("date") or "")
    time_s = str(body.get("time") or "")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", date_s):
        v.errors["date"] = "Elige una fecha"
    if not re.match(r"^\d{2}:\d{2}$", time_s):
        v.errors["time"] = "Elige un horario"
    note = v.note("note", body.get("note"), 300)
    v.done()
    prov = conn.execute("SELECT * FROM providers WHERE id = ?", (provider_id,)).fetchone()
    if not prov:
        raise ApiError(404, "not_found", "No encontramos ese proveedor.")
    svc = conn.execute("SELECT * FROM services WHERE id = ? AND provider_id = ? AND visible = 1", (service_id, provider_id)).fetchone()
    if not svc:
        raise ApiError(422, "validation", "Servicio no disponible.", {"service_id": "Ese servicio no está disponible"})
    _own_pet(conn, user, pet_id)
    slot = next((s for s in free_slots(conn, prov, date_s) if s["time"] == time_s), None)
    if slot is None:
        raise ApiError(422, "validation", "Horario inválido.", {"time": "Ese horario no existe para el proveedor"})
    if not slot["available"]:
        raise ApiError(409, "slot_taken", "Ese horario acaba de ocuparse. Elige otro.", {"time": "Ese horario acaba de ocuparse. Elige otro."})
    try:
        cur = conn.execute("INSERT INTO requests(owner_id,provider_id,service_id,pet_id,date,time,note,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
                           (user["id"], provider_id, service_id, pet_id, date_s, time_s, note, "pendiente", dbm.iso(dbm.now())))
        conn.commit()
    except sqlite3.IntegrityError:
        raise ApiError(409, "slot_taken", "Ese horario acaba de ocuparse. Elige otro.", {"time": "Ese horario acaba de ocuparse. Elige otro."})
    return request_dict(conn, conn.execute("SELECT * FROM requests WHERE id = ?", (cur.lastrowid,)).fetchone(), "owner")


def _provider_of(conn, user):
    p = conn.execute("SELECT * FROM providers WHERE user_id = ?", (user["id"],)).fetchone()
    if not p:
        raise ApiError(403, "forbidden", "Tu cuenta no tiene un negocio asociado.")
    return p


def list_requests(conn, user, q):
    status = (q.get("status") or [""])[0]
    where, args = [], []
    if user["role"] == "owner":
        where.append("owner_id = ?")
        args.append(user["id"])
    else:
        where.append("provider_id = ?")
        args.append(_provider_of(conn, user)["id"])
    if status:
        where.append("status = ?")
        args.append(status)
    rows = conn.execute(f"SELECT * FROM requests WHERE {' AND '.join(where)} ORDER BY date DESC, time DESC, id DESC LIMIT 200", args).fetchall()
    return [request_dict(conn, r, user["role"]) for r in rows]


def get_request(conn, user, rid):
    r = conn.execute("SELECT * FROM requests WHERE id = ?", (rid,)).fetchone()
    allowed = r and ((user["role"] == "owner" and r["owner_id"] == user["id"]) or
                     (user["role"] == "provider" and r["provider_id"] == _provider_of(conn, user)["id"]))
    if not allowed:
        raise ApiError(404, "not_found", "No encontramos esa solicitud.")
    return r


def cancel_request(conn, user, rid):
    r = get_request(conn, user, rid)
    if user["role"] != "owner":
        raise ApiError(403, "forbidden", "Solo quien hizo la solicitud puede cancelarla.")
    if r["status"] not in ("pendiente", "aceptada"):
        raise ApiError(409, "bad_state", "Esta solicitud ya no se puede cancelar.")
    start = datetime.strptime(f"{r['date']} {r['time']}", "%Y-%m-%d %H:%M").replace(tzinfo=dbm.TZ)
    if r["status"] == "aceptada" and dbm.now() > start - timedelta(hours=FREE_CANCEL_HOURS):
        raise ApiError(409, "too_late", f"La cancelación gratuita es hasta {FREE_CANCEL_HOURS} horas antes. Llama al proveedor.")
    conn.execute("UPDATE requests SET status='cancelada', responded_at=COALESCE(responded_at, ?) WHERE id = ?", (dbm.iso(dbm.now()), rid))
    conn.commit()
    return request_dict(conn, conn.execute("SELECT * FROM requests WHERE id = ?", (rid,)).fetchone(), "owner")


def respond_request(conn, user, rid, body):
    r = get_request(conn, user, rid)
    if user["role"] != "provider":
        raise ApiError(403, "forbidden", "Solo el proveedor puede responder solicitudes.")
    action = body.get("action")
    if action not in ("accept", "reject"):
        raise ApiError(422, "validation", "Acción inválida.", {"action": "Elige aceptar o rechazar"})
    if r["status"] != "pendiente":
        raise ApiError(409, "bad_state", "Esta solicitud ya fue respondida.")
    reason = ""
    if action == "reject":
        reason = str(body.get("reason") or REJECT_REASONS[0]).strip()[:120] or REJECT_REASONS[0]
    status = "aceptada" if action == "accept" else "rechazada"
    conn.execute("UPDATE requests SET status=?, reject_reason=?, owner_seen=0, responded_at=? WHERE id = ?",
                 (status, reason, dbm.iso(dbm.now()), rid))
    conn.commit()
    return request_dict(conn, conn.execute("SELECT * FROM requests WHERE id = ?", (rid,)).fetchone(), "provider")


def mark_seen(conn, user):
    conn.execute("UPDATE requests SET owner_seen = 1 WHERE owner_id = ? AND owner_seen = 0", (user["id"],))
    conn.commit()


def notification_count(conn, user):
    if user["role"] == "owner":
        return conn.execute("SELECT COUNT(*) FROM requests WHERE owner_id = ? AND owner_seen = 0", (user["id"],)).fetchone()[0]
    p = conn.execute("SELECT id FROM providers WHERE user_id = ?", (user["id"],)).fetchone()
    if not p:
        return 0
    return conn.execute("SELECT COUNT(*) FROM requests WHERE provider_id = ? AND status = 'pendiente'", (p["id"],)).fetchone()[0]


# ------------------------------------------------------------------ RF-09 servicios del proveedor
def _service_fields(body):
    v = Validator()
    d = {"name": v.text("name", body.get("name"), "Escribe el nombre del servicio", 2, 60),
         "price": v.number("price", body.get("price"), 1000, 2_000_000, "Indica un precio entre $1.000 y $2.000.000", required=True),
         "unit": v.choice("unit", body.get("unit") or "por servicio", tuple(UNITS), "Elige la unidad del precio"),
         "duration": v.text("duration", body.get("duration"), "Máximo 20 caracteres", 0, 20, required=False),
         "conditions": v.note("conditions", body.get("conditions"), 300)}
    v.done()
    return d


def list_own_services(conn, user):
    p = _provider_of(conn, user)
    return {"provider": {"id": p["id"], "name": p["name"], "category": p["category"], "hours_text": p["hours_text"], "address": p["address"]},
            "services": [service_dict(s) for s in conn.execute("SELECT * FROM services WHERE provider_id = ? ORDER BY id", (p["id"],))]}


def create_service(conn, user, body):
    p = _provider_of(conn, user)
    d = _service_fields(body)
    cur = conn.execute("INSERT INTO services(provider_id,name,price,unit,duration,conditions,visible) VALUES (?,?,?,?,?,?,1)",
                       (p["id"], d["name"], d["price"], d["unit"], d["duration"], d["conditions"]))
    conn.commit()
    return service_dict(conn.execute("SELECT * FROM services WHERE id = ?", (cur.lastrowid,)).fetchone())


def update_service(conn, user, sid, body):
    p = _provider_of(conn, user)
    s = conn.execute("SELECT * FROM services WHERE id = ? AND provider_id = ?", (sid, p["id"])).fetchone()
    if not s:
        raise ApiError(404, "not_found", "No encontramos ese servicio.")
    if set(body) == {"visible"}:
        conn.execute("UPDATE services SET visible = ? WHERE id = ?", (1 if body["visible"] is True else 0, sid))
    else:
        d = _service_fields(body)
        conn.execute("UPDATE services SET name=?,price=?,unit=?,duration=?,conditions=? WHERE id=?",
                     (d["name"], d["price"], d["unit"], d["duration"], d["conditions"], sid))
    conn.commit()
    return service_dict(conn.execute("SELECT * FROM services WHERE id = ?", (sid,)).fetchone())


# ------------------------------------------------------------------ reportes del proveedor
def provider_report(conn, user, q):
    p = _provider_of(conn, user)
    try:
        days = int((q.get("days") or ["30"])[0])
    except ValueError:
        days = 30
    days = days if days in (7, 30, 90) else 30
    since = dbm.iso(dbm.now() - timedelta(days=days))
    rows = conn.execute("SELECT r.*, s.name AS service_name FROM requests r JOIN services s ON s.id = r.service_id "
                        "WHERE r.provider_id = ? AND r.created_at >= ?", (p["id"], since)).fetchall()
    by = {k: sum(1 for r in rows if r["status"] == k) for k in ("pendiente", "aceptada", "rechazada", "cancelada")}
    answered = by["aceptada"] + by["rechazada"]
    resp = []
    for r in rows:
        if r["responded_at"] and r["status"] in ("aceptada", "rechazada"):
            resp.append((datetime.fromisoformat(r["responded_at"]) - datetime.fromisoformat(r["created_at"])).total_seconds() / 3600)
    now = dbm.now().replace(tzinfo=None)
    weeks = []
    n_weeks = max(1, min(12, days // 7 + (1 if days % 7 else 0)))
    for i in range(n_weeks - 1, -1, -1):
        end, start = now - timedelta(days=7 * i), now - timedelta(days=7 * (i + 1))
        cnt = sum(1 for r in rows if start < datetime.fromisoformat(r["created_at"]) <= end)
        weeks.append({"label": f"{start.day}/{start.month}–{end.day}/{end.month}", "count": cnt})
    top = {}
    for r in rows:
        top[r["service_name"]] = top.get(r["service_name"], 0) + 1
    reasons = {}
    for r in rows:
        if r["status"] == "rechazada" and r["reject_reason"]:
            reasons[r["reject_reason"]] = reasons.get(r["reject_reason"], 0) + 1
    insight = None
    if reasons:
        reason, n = max(reasons.items(), key=lambda kv: kv[1])
        total_rej = sum(reasons.values())
        insight = f"El {round(100 * n / total_rej)}% de los rechazos fue por «{reason.lower()}». Revisa tus cupos para reducirlos."
    return {"days": days, "total": len(rows), "by_status": by,
            "acceptance_rate": round(100 * by["aceptada"] / answered) if answered else None,
            "avg_response_hours": round(sum(resp) / len(resp), 1) if resp else None,
            "rating": p["rating"], "review_count": p["review_count"], "weekly": weeks,
            "top_services": sorted(({"name": k, "count": v} for k, v in top.items()), key=lambda x: -x["count"])[:5], "insight": insight}


def provider_dashboard(conn, user):
    p = _provider_of(conn, user)
    today = dbm.now().strftime("%Y-%m-%d")
    pend = conn.execute("SELECT COUNT(*) FROM requests WHERE provider_id = ? AND status = 'pendiente'", (p["id"],)).fetchone()[0]
    todays = conn.execute("SELECT COUNT(*) FROM requests WHERE provider_id = ? AND status = 'aceptada' AND date = ?", (p["id"], today)).fetchone()[0]
    rep = provider_report(conn, user, {"days": ["30"]})
    return {"provider": {"id": p["id"], "name": p["name"]}, "pending": pend, "today": todays, "rating": p["rating"],
            "avg_response_hours": rep["avg_response_hours"]}
