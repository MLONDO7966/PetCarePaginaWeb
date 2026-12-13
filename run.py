"""Punto de entrada: python run.py  ->  http://localhost:8000"""
import argparse
import os

from backend.server import build_server

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Servidor de PetCare (MVP)")
    ap.add_argument("--host", default=os.environ.get("PETCARE_HOST", "127.0.0.1"))
    ap.add_argument("--port", type=int, default=int(os.environ.get("PETCARE_PORT", "8000")))
    ap.add_argument("--db", default=os.environ.get("PETCARE_DB", os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "petcare.db")))
    args = ap.parse_args()
    os.makedirs(os.path.dirname(args.db), exist_ok=True)
    srv = build_server(args.host, args.port, args.db)
    print(f"PetCare en http://{args.host}:{args.port}  (base de datos: {args.db})\nCuentas demo: laura@petcare.test (propietaria) y happy@petcare.test (proveedor), contraseña Petcare2026")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor detenido.")
