# Pusula — Kişisel Aile LGS & Matematik Yol Arkadaşı (v2.0)

7. sınıfta (Türkiye Yüzyılı Maarif Modeli) okuyan öğrencinin 8. sınıf LGS gününe kadar babasıyla yürüttüğü **Matematik derslerini**, **haftalık çalışma planını**, **fotoğraflı "Babama Soracağım" kutusunu**, **aralıklı tekrarlı Yanlış Defterini** ve **deneme net / hata radarını** tek çatı altında toplayan özel aile uygulamasıdır.

## Sabit 3 Aile Rolü
Dışarıya açık kayıt (`/register`) tamamen kapalıdır. Yalnızca 3 sabit aile hesabı bulunur:
- **`baba` (`coach`):** Müfredat ve 3 aşamalı Matematik ustalığı (*Konu → Klasik → Yeni Nesil*), haftalık plan, soru çözümü + tekrar tarihi planlama, özel koç gözlem notları, deneme & hata radarı ve aile ayarları.
- **`kizim` (`student`):** Yargılayıcı kırmızı uyarılar içermeyen günlük/haftalık çalışma planı, soru sayacı, kamerayla sıkıştırmalı **"Babama Soracağım"** soru gönderimi, çözüm ipucu gizli **Yanlış Defteri** tekrarları ve kendi denemelerini ekleme.
- **`anne` (`viewer`):** Tamamen salt-okunur (read-only), sade haftalık tempo, paylaşılan ders özetleri, müfredat tamamlanma oranları ve net gelişim grafikleri.

---

## Yerel Kurulum ve Çalıştırma

1. Eğer `.env` dosyanız yoksa `.env.example` şablonundan oluşturup yerel PostgreSQL bağlantınızı düzenleyin (`cp -n` mevcut `.env` dosyasının üzerine yazmaz):
   ```bash
   cp -n .env.example .env
   ```
2. Bağımlılıkları kurun, veritabanı tablolarını oluşturun ve 3 aile hesabıyla hazır 7. & 8. sınıf müfredatını tohumlayın:
   ```bash
   pnpm install
   pnpm db:migrate
   pnpm db:seed
   ```
   *(İsteğe bağlı olarak tüm ekranları dolu görmek için örnek verilerle tohumlayabilirsiniz: `pnpm db:seed --demo`)*
3. Geliştirme sunucusunu başlatın:
   ```bash
   pnpm dev
   ```
4. Doğrulama ve testler:
   ```bash
   pnpm typecheck
   pnpm test
   pnpm build
   ```

---

## Hetzner / Kişisel Sunucu Docker Kurulumu ve Yedekleme

1. Sunucuda `.env` değişkenlerini (`POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`) tanımlayın ve konteynerleri başlatın:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
2. İlk kurulumda migration ve `db:seed` çalıştırın. Veritabanı `postgres_data`, soru fotoğrafları ise `uploads_data` kalıcı volume'larında saklanır.
3. **Tek Komutluk Yedekleme (`pg_dump` + Fotoğraflar):**
   ```bash
   chmod +x scripts/backup.sh
   ./scripts/backup.sh
   ```
   Bu komut `./backups/<tarih_saat>/` altına hem PostgreSQL veritabanı dökümünü (`pusula_db.dump`) hem de tüm soru/çözüm görsellerini (`pusula_uploads.tar.gz`) yedekler.
