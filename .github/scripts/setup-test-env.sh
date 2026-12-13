#!/usr/bin/env bash
# Fresh GitHub-hosted test jobs only; never use production credentials.
set -euo pipefail

[[ "${GITHUB_ACTIONS:-}" == "true" ]] || {
  echo "This script is for GitHub Actions only." >&2
  exit 1
}
refuse_existing() {
  [[ ! -e .env && ! -L .env ]] || {
    echo "Refusing to overwrite an existing .env." >&2
    exit 1
  }
}
refuse_existing
umask 077
set -o noclobber
postgres_password="$(openssl rand -hex 24)"
admin_password="$(openssl rand -hex 24)"
secret_key="$(openssl rand -hex 32)"
cat > .env <<EOF
FASTAPI_ENV=development
PROJECT_NAME=Gold CI
SECRET_KEY=$secret_key
FIRST_SUPERUSER=admin@example.com
FIRST_SUPERUSER_PASSWORD=$admin_password
POSTGRES_PASSWORD=$postgres_password
DATABASE_URL=postgresql://postgres:$postgres_password@localhost:5433/app
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_TLS=false
EMAILS_FROM_EMAIL=info@example.com
TASKS_EAGER=true
STORAGE_BACKEND=local
AI_PROVIDER=fake
INSTAGRAM_PROVIDER=fake
OCR_ENABLED=false
EOF
docker compose config --quiet
