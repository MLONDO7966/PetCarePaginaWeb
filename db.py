"""Persistencia con SQLite: esquema, conexión y datos de demostración."""
import random
import sqlite3
from datetime import datetime, timedelta, timezone

from . import security

# Bogotá no usa horario de verano: UTC-5 fijo.
TZ = timezone(timedelta(hours=-5))


def now() -> datetime:
    return datetime.now(TZ).replace(microsecond=0)


def iso(dt: datetime) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S")


SCHEMA = """
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  role          TEXT NOT NULL CHECK (role IN ('owner','provider')),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  phone         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt          TEXT NOT NULL,
  consent_at    TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pets (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  species    TEXT NOT NULL CHECK (species IN ('Perro','Gato','Otra')),
  breed      TEXT,
  age_years  INTEGER,
  weight_kg  REAL,
  care_notes TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS providers (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL CHECK (category IN ('vet','pel','pas','cui')),
  description  TEXT NOT NULL DEFAULT '',
  address      TEXT NOT NULL DEFAULT '',
  locality     TEXT NOT NULL,
  distance_km  REAL NOT NULL DEFAULT 5,
  rating       REAL NOT NULL DEFAULT 0,
  review_count INTEGER NOT NULL DEFAULT 0,
  verified     INTEGER NOT NULL DEFAULT 0,
  open_days    TEXT NOT NULL DEFAULT '1,2,3,4,5,6',
  slot_times   TEXT NOT NULL DEFAULT '08:00,09:00,10:00,11:00,14:00,15:00,16:00',
  hours_text   TEXT NOT NULL DEFAULT 'Lun a sáb: 8:00 a. m. – 5:00 p. m.',
  conditions   TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS services (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  price       INTEGER NOT NULL CHECK (price > 0),
  unit        TEXT NOT NULL DEFAULT 'por servicio',
  duration    TEXT NOT NULL DEFAULT '',
  conditions  TEXT NOT NULL DEFAULT '',
  visible     INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  author      TEXT NOT NULL,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id      INTEGER NOT NULL REFERENCES users(id),
  provider_id   INTEGER NOT NULL REFERENCES providers(id),
  service_id    INTEGER NOT NULL REFERENCES services(id),
  pet_id        INTEGER NOT NULL REFERENCES pets(id),
  date          TEXT NOT NULL,
  time          TEXT NOT NULL,
  note          TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'pendiente'
                CHECK (status IN ('pendiente','aceptada','rechazada','cancelada')),
  reject_reason TEXT NOT NULL DEFAULT '',
  owner_seen    INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT NOT NULL,
  responded_at  TEXT
);

-- Evita la doble reserva del mismo horario aunque dos usuarios lo intenten a la vez.
CREATE UNIQUE INDEX IF NOT EXISTS ux_requests_slot
  ON requests(provider_id, date, time) WHERE status IN ('pendiente','aceptada');
CREATE INDEX IF NOT EXISTS ix_requests_owner    ON requests(owner_id, created_at);
CREATE INDEX IF NOT EXISTS ix_requests_provider ON requests(provider_id, created_at);
"""


def connect(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db(path: str, seed: bool = True) -> None:
    conn = connect(path)
    conn.executescript(SCHEMA)
    if seed and conn.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        seed_demo(conn)
    conn.commit()
    conn.close()


# ----------------------------------------------------------------------------
# Datos de demostración (no son datos reales de personas ni de negocios)
# ----------------------------------------------------------------------------
DEMO_PASSWORD = "Petcare2026"

PROVIDERS = [
    dict(email="happy@petcare.test", owner="Clínica Happy Pets", phone="3105550101", name="Clínica Veterinaria Happy Pets",
         category="vet", locality="Chapinero", address="Calle 63 # 9-42, Chapinero, Bogotá", distance=1.2, rating=4.8, reviews=120,
         desc="Clínica con atención profesional y cariñosa. Contamos con médicos veterinarios especializados, laboratorio y sala de vacunación.",
         days="1,2,3,4,5,6", slots="08:00,09:00,10:00,11:00,14:00,15:00,16:00", hours="Lun a sáb: 8:00 a. m. – 5:00 p. m.\nDom: cerrado",
         cond="Llega 10 min antes con el carné de vacunas. Cancelación gratuita hasta 4 horas antes.",
         services=[("Consulta general", 80000, "por consulta", "30 min", 1), ("Vacunación", 60000, "por dosis", "15 min", 1),
                   ("Desparasitación", 45000, "por servicio", "15 min", 1), ("Urgencias nocturnas", 150000, "por servicio", "", 0)],
         reviews_data=[("Andrés P.", 5, "Muy amables con mi perrita, explicaron todo el tratamiento y el precio desde el inicio."),
                       ("Carolina R.", 4, "Buena atención, aunque hubo algo de espera el sábado.")]),
    dict(email="vetplus@petcare.test", owner="VetPlus Usaquén", phone="3105550102", name="VetPlus Usaquén",
         category="vet", locality="Usaquén", address="Carrera 7 # 119-20, Usaquén, Bogotá", distance=2.4, rating=4.6, reviews=98,
         desc="Veterinaria con atención de urgencias las 24 horas y hospitalización.",
         days="1,2,3,4,5,6,7", slots="08:00,09:00,10:00,11:00,14:00,15:00,16:00,17:00", hours="Todos los días: 24 horas",
         cond="Para urgencias llama antes de llegar. Cancelación gratuita hasta 4 horas antes.",
         services=[("Consulta general", 95000, "por consulta", "30 min", 1), ("Urgencias 24 h", 180000, "por servicio", "", 1)],
         reviews_data=[("Mariana G.", 5, "Me atendieron una urgencia de madrugada con mucha calma."),
                       ("Felipe T.", 4, "Excelente equipo, el parqueadero es pequeño.")]),
    dict(email="mimos@petcare.test", owner="Peluquería Mimos", phone="3105550103", name="Peluquería Canina Mimos",
         category="pel", locality="Teusaquillo", address="Calle 45 # 19-30, Teusaquillo, Bogotá", distance=1.8, rating=4.6, reviews=64,
         desc="Baño, corte y spa canino con productos hipoalergénicos.",
         days="2,3,4,5,6", slots="09:00,11:00,14:00,16:00", hours="Mar a sáb: 9:00 a. m. – 6:00 p. m.\nDom y lun: cerrado",
         cond="Perros con pulgas o garrapatas tienen un recargo. Cancelación gratuita hasta 4 horas antes.",
         services=[("Baño y corte", 55000, "por servicio", "90 min", 1), ("Baño", 40000, "por servicio", "60 min", 1)],
         reviews_data=[("Laura V.", 5, "Mi perro salió feliz y muy bien peinado."), ("Camilo A.", 4, "Puntuales y cuidadosos.")]),
    dict(email="paseo@petcare.test", owner="Paseo Seguro", phone="3105550104", name="Paseo Seguro",
         category="pas", locality="Chapinero", address="Zona Chapinero Alto, Bogotá", distance=0.9, rating=4.7, reviews=51,
         desc="Paseadores con experiencia, seguro de responsabilidad y reportes de cada paseo.",
         days="1,2,3,4,5,6,7", slots="06:00,07:00,08:00,16:00,17:00,18:00", hours="Todos los días: 6:00 a. m. – 7:00 p. m.",
         cond="Se requiere correa y bolsas. Perros reactivos solo en paseo individual.",
         services=[("Paseo grupal", 25000, "por hora", "60 min", 1), ("Paseo individual", 35000, "por hora", "60 min", 1)],
         reviews_data=[("Sofía M.", 5, "Me envían fotos del paseo. Muy confiables."), ("Daniel R.", 4, "Buen servicio, a veces cambian de paseador.")]),
    dict(email="animal@petcare.test", owner="Animal Care", phone="3105550105", name="Animal Care",
         category="vet", locality="Teusaquillo", address="Avenida Caracas # 39-15, Teusaquillo, Bogotá", distance=3.1, rating=4.7, reviews=86,
         desc="Consulta general y laboratorio clínico con resultados el mismo día.",
         days="1,2,3,4,5,6", slots="08:00,09:00,10:00,11:00,14:00,15:00,16:00", hours="Lun a sáb: 8:00 a. m. – 5:00 p. m.\nDom: cerrado",
         cond="Resultados de laboratorio el mismo día. Cancelación gratuita hasta 4 horas antes.",
         services=[("Consulta general", 70000, "por consulta", "30 min", 1), ("Laboratorio clínico", 65000, "por servicio", "20 min", 1)],
         reviews_data=[("Natalia C.", 5, "Resultados rápidos y precios claros."), ("Esteban L.", 4, "Muy profesionales.")]),
    dict(email="huellitas@petcare.test", owner="Casa Huellitas", phone="3105550106", name="Casa Huellitas",
         category="cui", locality="Suba", address="Calle 145 # 91-20, Suba, Bogotá", distance=4.5, rating=4.9, reviews=40,
         desc="Guardería diurna y hospedaje en casa de campo con zonas verdes y supervisión permanente.",
         days="1,2,3,4,5,6,7", slots="08:00,09:00,10:00", hours="Todos los días: 8:00 a. m. – 6:00 p. m.",
         cond="Carné de vacunas al día. Se entregan fotos diarias.",
         services=[("Guardería diurna", 50000, "por día", "", 1), ("Hospedaje", 90000, "por noche", "", 1)],
         reviews_data=[("Isabel F.", 5, "Dejé a mi gata una semana y volvió tranquila."), ("Jorge H.", 5, "Excelente trato y mucha comunicación.")]),
]

EXTRA_OWNERS = [("Julián Gómez", "julian@petcare.test", "3115550201", "Toby", "Perro", "Criollo", 1),
                ("Sara López", "sara@petcare.test", "3115550202", "Nala", "Gato", "Siamés", 4),
                ("Andrés Pardo", "andres@petcare.test", "3115550203", "Rocky", "Perro", "Labrador", 5),
                ("Carolina Ruiz", "carolina@petcare.test", "3115550204", "Mía", "Perro", "Schnauzer", 3),
                ("Diego Ramírez", "diego@petcare.test", "3115550205", "Simón", "Gato", "Criollo", 2),
                ("Paula Mejía", "paula@petcare.test", "3115550206", "Coco", "Perro", "Poodle", 6)]


def _user(conn, role, name, email, phone):
    h, s = security.hash_password(DEMO_PASSWORD)
    t = iso(now())
    cur = conn.execute("INSERT INTO users(role,name,email,phone,password_hash,salt,consent_at,created_at) VALUES (?,?,?,?,?,?,?,?)",
                       (role, name, email, phone, h, s, t, t))
    return cur.lastrowid


def seed_demo(conn: sqlite3.Connection) -> None:
    rng = random.Random(42)
    today = now()
    laura = _user(conn, "owner", "Laura Martínez", "laura@petcare.test", "3001234567")
    max_id = conn.execute("INSERT INTO pets(owner_id,name,species,breed,age_years,weight_kg,care_notes,created_at) VALUES (?,?,?,?,?,?,?,?)",
                          (laura, "Max", "Perro", "Golden Retriever", 3, 30, "Alérgico al pollo. Se pone nervioso con el secador.", iso(today))).lastrowid
    conn.execute("INSERT INTO pets(owner_id,name,species,breed,age_years,weight_kg,care_notes,created_at) VALUES (?,?,?,?,?,?,?,?)",
                 (laura, "Luna", "Gato", "Criollo", 2, 4, "", iso(today)))
    pool = []
    for name, email, phone, pet, species, breed, age in EXTRA_OWNERS:
        uid = _user(conn, "owner", name, email, phone)
        pid = conn.execute("INSERT INTO pets(owner_id,name,species,breed,age_years,weight_kg,care_notes,created_at) VALUES (?,?,?,?,?,?,?,?)",
                           (uid, pet, species, breed, age, None, "", iso(today))).lastrowid
        pool.append((uid, pid))

    prov_ids, svc_ids = {}, {}
    for p in PROVIDERS:
        uid = _user(conn, "provider", p["owner"], p["email"], p["phone"])
        pid = conn.execute(
            "INSERT INTO providers(user_id,name,category,description,address,locality,distance_km,rating,review_count,verified,open_days,slot_times,hours_text,conditions)"
            " VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (uid, p["name"], p["category"], p["desc"], p["address"], p["locality"], p["distance"], p["rating"], p["reviews"], 1,
             p["days"], p["slots"], p["hours"], p["cond"])).lastrowid
        prov_ids[p["name"]] = pid
        svc_ids[pid] = []
        for n, price, unit, dur, vis in p["services"]:
            svc_ids[pid].append(conn.execute("INSERT INTO services(provider_id,name,price,unit,duration,conditions,visible) VALUES (?,?,?,?,?,?,?)",
                                             (pid, n, price, unit, dur, "", vis)).lastrowid)
        for a, st, c in p["reviews_data"]:
            conn.execute("INSERT INTO reviews(provider_id,author,stars,comment) VALUES (?,?,?,?)", (pid, a, st, c))

    happy = prov_ids["Clínica Veterinaria Happy Pets"]
    taken = set()

    def free_slot(pid, base_date, slots):
        for _ in range(60):
            d = (base_date + timedelta(days=rng.randint(0, 6))).strftime("%Y-%m-%d")
            t = rng.choice(slots)
            if (pid, d, t) not in taken and datetime.strptime(d, "%Y-%m-%d").isoweekday() != 7:
                taken.add((pid, d, t))
                return d, t
        raise RuntimeError("sin cupo")

    def add(owner, pet, pid, sid, d, t, status, created, reason="", responded=None, note=""):
        conn.execute("INSERT INTO requests(owner_id,provider_id,service_id,pet_id,date,time,note,status,reject_reason,owner_seen,created_at,responded_at)"
                     " VALUES (?,?,?,?,?,?,?,?,?,?,?,?)", (owner, pid, sid, pet, d, t, note, status, reason, 1, created, responded))

    # Historial del último mes para la clínica demo (alimenta el módulo de reportes).
    hs = PROVIDERS[0]["slots"].split(",")
    weights = [0.46, 0.30, 0.17, 0.07]
    n_acc, n_rej, n_pen = 36, 7, 3
    plan = ["aceptada"] * n_acc + ["rechazada"] * n_rej
    rng.shuffle(plan)
    for st in plan:
        created = today - timedelta(days=rng.randint(2, 34), hours=rng.randint(0, 9), minutes=rng.randint(0, 59))
        service_day = created + timedelta(days=rng.randint(1, 4))
        d = service_day.strftime("%Y-%m-%d")
        t = rng.choice(hs)
        if (happy, d, t) in taken or service_day.isoweekday() == 7:
            d = (service_day + timedelta(days=1)).strftime("%Y-%m-%d")
            if (happy, d, t) in taken or (service_day + timedelta(days=1)).isoweekday() == 7:
                continue
        taken.add((happy, d, t))
        owner, pet = rng.choice(pool)
        sid = rng.choices(svc_ids[happy][:3], weights=weights[:3])[0]
        responded = created + timedelta(hours=rng.choice([1, 1, 2, 2, 2, 3, 3, 4]), minutes=rng.randint(0, 40))
        reason = "" if st == "aceptada" else rng.choice(["Sin disponibilidad en ese horario"] * 5 + ["Servicio no disponible"] * 2)
        add(owner, pet, happy, sid, d, t, st, iso(created), reason, iso(responded))
    # Solicitudes pendientes recientes (visibles en el panel del proveedor).
    for i in range(n_pen):
        owner, pet = pool[i]
        d, t = free_slot(happy, today + timedelta(days=1 + i), hs)
        add(owner, pet, happy, svc_ids[happy][i % 3], d, t, "pendiente", iso(today - timedelta(hours=2 + i)),
            note=["Control anual y revisión de oídos", "Refuerzo de rabia", ""][i])

    # Solicitudes de Laura, una en cada estado, para demostrar el seguimiento.
    mimos, paseo = prov_ids["Peluquería Canina Mimos"], prov_ids["Paseo Seguro"]
    d, t = free_slot(happy, today + timedelta(days=2), hs)
    add(laura, max_id, happy, svc_ids[happy][0], d, t, "pendiente", iso(today - timedelta(hours=1)), note="Control anual")
    d = (today + timedelta(days=3)).strftime("%Y-%m-%d")
    while datetime.strptime(d, "%Y-%m-%d").isoweekday() in (1, 7):
        d = (datetime.strptime(d, "%Y-%m-%d") + timedelta(days=1)).strftime("%Y-%m-%d")
    taken.add((mimos, d, "14:00"))
    add(laura, max_id, mimos, svc_ids[mimos][0], d, "14:00", "aceptada", iso(today - timedelta(days=1)), responded=iso(today - timedelta(hours=20)))
    d = (today - timedelta(days=3)).strftime("%Y-%m-%d")
    add(laura, max_id, paseo, svc_ids[paseo][1], d, "07:00", "rechazada", iso(today - timedelta(days=5)),
        "Sin disponibilidad en ese horario", iso(today - timedelta(days=4, hours=21)))
    conn.commit()
