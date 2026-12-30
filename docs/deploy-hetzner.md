# Hetzner Canlı Kurulum & Otomatik Deploy Rehberi

Bu rehber, **Pusula** uygulamasını `46.225.84.17` Hetzner sunucusunda mevcut **ortak PostgreSQL Docker konteyneri** ve **`https://pusula.egitimhaber.gen.tr`** alan adıyla yayınlamak ve `main` dalına PR birleştirildiğinde otomatik deploy etmek için hazırlanmıştır.

---

## 1. Sunucuda Ortak PostgreSQL & Docker Ağını Kontrol Etme

Sunucuya SSH ile bağlanıp ortak Docker ağının adını ve ortak PostgreSQL konteyner adını kontrol edin:

```bash
docker ps
docker network ls
```

Ortak PostgreSQL konteynerinde `pusula` veritabanını oluşturun (örnek konteyner adı `postgres` varsayıldı):

```bash
docker exec -it postgres psql -U postgres -c "CREATE DATABASE pusula;"
```

---

## 2. Projeyi Sunucuya Klonlama ve `.env` Hazırlama

```bash
mkdir -p /opt/pusula
git clone https://github.com/biteker/pusula.git /opt/pusula
cd /opt/pusula
cp .env.hetzner.example .env
nano .env
```

`.env` dosyasında şu alanları kendi sunucunuza göre düzenleyin:
- `SHARED_DOCKER_NETWORK` → Ortak PostgreSQL (ve varsa reverse proxy) ile aynı Docker ağının adı
- `DATABASE_URL` → Ortak Postgres konteynerine bağlantı (`postgresql://kullanici:sifre@postgres_konteyner_adi:5432/pusula`)
- `BETTER_AUTH_SECRET` → `openssl rand -base64 32` ile üretilmiş güçlü anahtar
- `BETTER_AUTH_URL` ve `NEXT_PUBLIC_APP_URL` → `https://pusula.egitimhaber.gen.tr`
- `SEED_*_PASSWORD` → Canlı aile hesapları (`huseyin`, `melis`, `gulsah`) için güçlü şifreler

---

## 3. İlk Kurulum (Migration, Seed ve Uygulamayı Başlatma)

```bash
cd /opt/pusula
docker compose -f docker-compose.hetzner.yml build app tools
docker compose -f docker-compose.hetzner.yml --profile tools run --rm tools pnpm db:migrate
docker compose -f docker-compose.hetzner.yml --profile tools run --rm tools pnpm db:seed
docker compose -f docker-compose.hetzner.yml up -d app
```

Sağlık kontrolü:
```bash
curl -s http://127.0.0.1:3010/api/health
```

---

## 4. Cloudflare & Reverse Proxy (`openresty`) Ayarı

1. **Cloudflare DNS:** `egitimhaber.gen.tr` altında `pusula` için `A` kaydı ekleyin → `46.225.84.17` (Proxy açık/turuncu bulut).
2. **Sunucudaki OpenResty / Nginx Proxy Manager:**
   - Domain: `pusula.egitimhaber.gen.tr`
   - Forward Hostname / Port: Aynı Docker ağındaysa `pusula-app` port `3000` (veya host üzerinden `127.0.0.1:3010`)
   - SSL: Let's Encrypt veya Cloudflare Origin sertifikası (Cloudflare SSL modu: **Full (strict)**).

---

## 5. GitHub Actions Otomatik Deploy (PR → `main` Merge)

GitHub reposunda **Settings → Secrets and variables → Actions** altına şu secret'ları ekleyin:

| Secret Adı | Zorunlu? | Açıklama |
| --- | --- | --- |
| `HETZNER_SSH_KEY` | Evet | Sunucuya bağlanabilecek SSH private key içeriği |
| `HETZNER_HOST` | Opsiyonel | Varsayılan: `46.225.84.17` |
| `HETZNER_USER` | Opsiyonel | Varsayılan: `root` |
| `HETZNER_PORT` | Opsiyonel | Varsayılan: `22` |
| `HETZNER_DEPLOY_PATH` | Opsiyonel | Varsayılan: `/opt/pusula` |

*(Öneri: GitHub → Settings → Branches üzerinden `main` dalına **Require a pull request before merging** kuralını açarsanız doğrudan `main` push'ları engellenir.)*

Bundan sonra her geliştirme için yeni bir branch açıp `main` dalına PR birleştirdiğinizde `.github/workflows/deploy.yml` otomatik olarak:
1. `pnpm typecheck` ve `pnpm build` ile kodu doğrular,
2. Hetzner sunucusuna SSH ile bağlanıp `git pull` yapar,
3. Yeni Docker imajını derler, `db:migrate` çalıştırır ve `pusula-app` konteynerini sıfır veri kaybıyla günceller.
