"""Central configuration. Everything can be overridden with environment variables."""
import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

# SQLite for local development. For PostgreSQL set e.g.
#   DATABASE_URL=postgresql+psycopg://user:password@localhost/tecso
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'tecso.db'}")

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads")))
MAX_UPLOAD_BYTES = 3 * 1024 * 1024

# Supabase Storage is optional for local development. When configured, uploads are
# sent from the backend using a server-only service-role key (never the anon key).
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
SUPABASE_STORAGE_BUCKET = os.getenv("SUPABASE_STORAGE_BUCKET", "tecso-products")

ACCESS_TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_MINUTES", "720"))
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

# Reviews from the public wait for admin approval unless this is set to "true".
AUTO_APPROVE_REVIEWS = os.getenv("TECSO_AUTO_APPROVE_REVIEWS", "false").lower() == "true"

# Credentials created by the seed script (local testing only - change them in production).
ADMIN_USERNAME = os.getenv("TECSO_ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("TECSO_ADMIN_PASSWORD", "Admin@12345")


def _load_secret() -> str:
    env = os.getenv("TECSO_SECRET_KEY")
    if env:
        return env
    path = BASE_DIR / ".secret_key"
    if path.exists():
        return path.read_text().strip()
    key = secrets.token_urlsafe(48)
    path.write_text(key)
    try:
        path.chmod(0o600)
    except OSError:
        pass
    return key


SECRET_KEY = _load_secret()
