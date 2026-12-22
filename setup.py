"""Generate local credentials without replacing existing configuration."""
import secrets
from pathlib import Path
path = Path(__file__).resolve().parent / ".env"
with path.open("x") as f:
    path.chmod(0o600)
    for key in ["SECRET_KEY","STAFF_CODE","ADMIN_CODE","PG_PASSWORD"]:
        f.write(f"{key}={secrets.token_hex(24)}\n")
    f.write("DATABASE_URL=sqlite:///pulse.db\nRETENTION_DAYS=180\nSECURE_COOKIE=0\n")
print("Read staff invitations from .env and keep them private.")
