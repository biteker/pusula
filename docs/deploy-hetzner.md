# Hetzner Canlı Kurulum & Otomatik Deploy Rehberi

Bu kurulum, `mangala-prime` projenizdeki mevcut Hetzner (`46.225.84.17`) yapısıyla birebir uyumlu hazırlanmıştır:
- **Ortak Docker Ağı:** `web-network` (`external: true`)
- **Sunucu Klasörü:** `/var/www/pusula`
- **Container Registry:** `ghcr.io/biteker/pusula:latest` (build GitHub Actions'ta yapılır, sunucu yorulmaz)
- **Domain:** `https://pusula.egitimhaber.gen.tr`

---

## 1. GitHub Secrets Tanımlama

GitHub `biteker/pusula` reposunda **Settings → Secrets and variables → Actions** altına aşağıdaki secret'lar tanımlanmıştır:

- `SSH_HOST` → `46.225.84.17`
- `SSH_USER` → `root`
- `SSH_PRIVATE_KEY` → Hetzner sunucusu için üretilen Ed25519 deploy anahtarı (alternatif olarak `SSH_PASSWORD` da desteklenir)

---

## 2. Sunucuda `pusula` Veritabanı ve `.env` Hazırlama

Hetzner sunucusuna SSH ile bağlanın:

```bash
# 1) Ortak PostgreSQL konteynerinde pusula veritabanını oluşturun (konteyner adını docker ps ile doğrulayın)
docker exec -it postgres psql -U postgres -c "CREATE DATABASE pusula;"

# 2) Uygulama klasörünü ve .env dosyasını oluşturun
mkdir -p /var/www/pusula
nano /var/www/pusula/.env
```

`.env` içeriği için [.env.hetzner.example](../.env.hetzner.example) şablonunu kullanın (özellikle `DATABASE_URL` içindeki Postgres konteyner adı/şifresi ve `BETTER_AUTH_SECRET`).

---

## 3. PR Merge & İlk Seed

1. PR #1'i `main` dalına birleştirin → GitHub Actions otomatik olarak `ghcr.io/biteker/pusula:latest` ve `:tools` imajlarını derleyip sunucuya deploy eder ve `pnpm db:migrate` çalıştırır.
2. İlk kurulumda bir kez aile hesaplarını (`huseyin`, `melis`, `gulsah`) ve müfredatı yüklemek için sunucuda çalıştırın:
   ```bash
   docker run --rm --network web-network --env-file /var/www/pusula/.env ghcr.io/biteker/pusula:tools pnpm db:seed
   ```

---

## 4. Cloudflare & OpenResty Reverse Proxy

1. **Cloudflare DNS:** `pusula.egitimhaber.gen.tr` → `A` kaydı `46.225.84.17` (Proxy açık).
2. **OpenResty / Nginx Proxy Manager:**
   - Domain: `pusula.egitimhaber.gen.tr`
   - Forward Hostname: `pusula-app`
   - Forward Port: `3000`
   - SSL: Aktif (`Full (strict)`)
