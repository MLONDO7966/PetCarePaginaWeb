# PetCare — MVP

Plataforma web para **encontrar y solicitar servicios para mascotas** (veterinaria, peluquería, paseo, cuidado temporal).
Proyecto académico — Universidad Iberoamericana · Autora: María Isabel Londoño.

**Funcionalidad principal operativa:** buscar proveedores → ver detalle → solicitar un servicio (con fecha/hora disponibles) → el proveedor acepta o rechaza con motivo → el dueño ve el estado y puede cancelar. Incluye módulo de proveedor (servicios, panel y reportes).

## Ejecutar (solo Python 3.10+, sin dependencias)
```bash
python run.py                # http://127.0.0.1:8000
python -m unittest discover -s tests -v       # 47 pruebas automáticas
python tools/e2e_smoke.py http://127.0.0.1:8000   # recorrido e2e (requiere playwright)
```
Cuentas de demostración (contraseña `Petcare2026`): dueña `laura@petcare.test` · proveedor `happy@petcare.test`.
Variables: `PETCARE_HOST`, `PETCARE_PORT`, `PETCARE_DB`.

## Estructura
| Ruta | Contenido |
|---|---|
| `backend/` | API REST (`server.py`), reglas de negocio (`services.py`), SQLite (`db.py`), seguridad, validación |
| `frontend/` | 13 pantallas HTML + CSS/JS sin framework, conectadas a `/api` |
| `tests/` | Suite de pruebas de la API (incluye concurrencia, seguridad y rendimiento) |
| `tools/` | Recorrido e2e y resumen de usabilidad |
| `docs/` | Registro de defectos y protocolo/datos de usabilidad |

## Decisiones técnicas
SQLite con índice único parcial que impide **doble reserva** del mismo horario (también bajo concurrencia); contraseñas con PBKDF2-SHA256 (200 000 iteraciones); sesión por cookie `HttpOnly` con token guardado como hash; límite de intentos de login; consultas parametrizadas; CSP y cabeceras de seguridad.

## Alcance y límites del MVP
Sin pagos, sin geolocalización real (distancia de referencia), reseñas de solo lectura, horario del proveedor de solo lectura. Datos de demostración generados con semilla fija.
