#!/usr/bin/env bash
set -euo pipefail

# Pusula — Tek Komutluk Aile Yedekleme Betiği (PostgreSQL + Soru Fotoğrafları)
# Kullanım (yerel veya Hetzner sunucuda):
#   ./scripts/backup.sh

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_DIR="${BACKUP_ROOT:-./backups}/${TIMESTAMP}"
mkdir -p "${BACKUP_DIR}"

DB_CONTAINER="${PUSULA_DB_CONTAINER:-pusula-db}"
DB_USER="${POSTGRES_USER:-pusula}"
DB_NAME="${POSTGRES_DB:-pusula}"
UPLOADS_SOURCE="${UPLOAD_DIR:-./data/uploads}"

echo "→ [1/2] Veritabanı yedeği alınıyor (${DB_NAME})..."
if docker ps --format '{{.Names}}' | grep -qx "${DB_CONTAINER}"; then
  docker exec "${DB_CONTAINER}" pg_dump -U "${DB_USER}" -Fc "${DB_NAME}" > "${BACKUP_DIR}/pusula_db.dump"
elif [[ -n "${DATABASE_URL:-}" ]]; then
  pg_dump -Fc "${DATABASE_URL}" > "${BACKUP_DIR}/pusula_db.dump"
else
  echo "Uyarı: '${DB_CONTAINER}' konteyneri veya DATABASE_URL bulunamadı." >&2
  exit 1
fi

echo "→ [2/2] Soru ve çözüm fotoğrafları arşivleniyor..."
if docker volume ls --format '{{.Name}}' | grep -q "uploads_data$"; then
  VOL_NAME="$(docker volume ls --format '{{.Name}}' | grep 'uploads_data$' | head -n1)"
  docker run --rm -v "${VOL_NAME}:/uploads:ro" -v "$(realpath "${BACKUP_DIR}"):/backup" alpine \
    tar -czf /backup/pusula_uploads.tar.gz -C /uploads .
elif [[ -d "${UPLOADS_SOURCE}" ]]; then
  tar -czf "${BACKUP_DIR}/pusula_uploads.tar.gz" -C "${UPLOADS_SOURCE}" .
fi

echo "✓ Yedekleme tamamlandı: ${BACKUP_DIR}"
