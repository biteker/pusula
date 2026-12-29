# Pusula — Uygulama Planı (PLAN)

**Sürüm:** v1.1  
**Tarih:** 2026-12-28  
**Durum:** Onaylandı / Uygulamaya Hazır  
**Tahmini Toplam Süre:** ~7–8 Hafta (6 Faz, Dikey Dilim Yaklaşımı)

---

## Temel Mühendislik ve Teslimat İlkeleri
1. **Erken Değer Üretimi (Dikey Dilim):** Ürünün kalbi olan **Haftalık Veli Özeti + WhatsApp Akışı** en sona bırakılmaz; Faz 3'te takvim/yoklama verisiyle canlıya çıkar, Faz 4 (ödev + koçluk) ve Faz 5 (deneme netleri) eklendikçe özeti otomatik zenginleştirir.
2. **Sıfırıncı Günden Güvenlik:** Çoklu kiracı izolasyonu (PostgreSQL RLS + Bileşik FK + `requireAuthContext`) ve şifreli özel not (`private_note_encrypted`) sızıntı testleri **Faz 0'da kurulur ve her fazın Bitiş Kriteri'nde (DoD) zorunlu CI kapısı olarak koşar**.
3. **Katman Disiplini:** `src/domain/` altında framework bağımlılığı yasağı ESLint ile, `tsc --noEmit` ve test paketi ise GitHub Actions CI ile her commit'te doğrulanır.

---

## Faz 0 — Çekirdek İskelet, RLS İzolasyonu, Kimlik ve Kriptografi *(~1 Hafta)*
**Hedef:** Çalışan Next.js PWA iskeleti, RLS korumalı PostgreSQL + Drizzle altyapısı, Better Auth (`email` + `username` + `bearer`), çoklu çalışma alanı seçici ve şifreleme/hız sınırlama katmanı.
- [ ] Next.js (App Router, TypeScript strict), Tailwind CSS + shadcn/ui mobil-öncelikli kabuk, `manifest.webmanifest` ve ESLint `src/domain/` izolasyon kuralı
- [ ] PostgreSQL bağlantısı (`src/db/`), `withTenantTransaction()` (`SET LOCAL app.current_tenant_id`) RLS yardımcısı ve GitHub Actions CI boru hattı
- [ ] Çekirdek şema + ilk migration: `users`, `sessions` (`active_membership_id`), `accounts`, `verifications`, `tenants` (`is_tutor_enabled`, `is_coach_enabled`, `plan_code`, `max_active_students`), `tenant_memberships`, `consent_logs`, `audit_logs`
- [ ] `src/server/crypto.ts` (AES-256-GCM özel not şifreleme + HMAC-SHA256 davet özeti) ve `src/server/rate-limit.ts` birim testleri
- [ ] Better Auth kurulumu, eğitmen kayıt (`/register` + KVKK/DPA onayı), yarım kalan kayıt kurtarma (`/onboarding`), giriş (`/login`), e-posta ile şifre sıfırlama ve tüm cihazlardan çıkış
- [ ] `requireAuthContext()` ve üst menü **Çalışma Alanı / Rol Değiştirici (Workspace Switcher)**

**Bitiş Kriteri (DoD):** Eğitmen mod seçerek (`Özel Ders` / `Koçluk` / `Her İkisi`) kayıt olup giriş yapabiliyor; yarım kalan kayıt `/onboarding` ile kurtarılıyor; RLS çapraz tenant izolasyon entegrasyon testi CI'da yeşil geçiyor.

---

## Faz 1 — Öğrenci/Veli Yönetimi, Çoklu Üyelik Daveti ve Onboarding *(~1.5 Hafta)*
**Hedef:** Eğitmenin tekil veya CSV ile öğrenci ekleyebilmesi; öğrenci ve velinin hem yeni hesapla hem mevcut hesapla güvenli davet kabul edebilmesi ve KVKK veli onay akışı.
- [ ] `students`, `parent_students`, `invites`, `local_password_resets` tabloları (bileşik FK + RLS politikaları ile) ve `src/domain/phone/` E.164 telefon normalizasyon testleri
- [ ] İlk giriş 3 adımlı hızlı kurulum sihirbazı, tek tıkla silinebilen **"Örnek Öğrenci (Demo)"** ve **CSV/Tablo Yapıştır ile Toplu Öğrenci Ekleme**
- [ ] Öğrenci oluşturma, düzenleme, veli bağlantısı yönetimi, tekil/sezon sonu toplu arşivleme, öğrenci verisini JSON/CSV dışa aktarma ve kalıcı silme
- [ ] Yüksek entropili davet kodu (`PSL-XXXX-XXXX`, 8 rastgele Base32 karakter) ve link üretimi/iptali; PII sızdırmayan ve `GET` önizleme botlarında tükenmeyen `/invite/[token]` ekranı
- [ ] İki yollu davet kabulü: **Yeni Hesap (e-posta veya kullanıcı adı + şifre)** ve **Mevcut Hesabımla Giriş Yap ve Kabul Et** (2 öğretmenli öğrenci / 2 çocuklu veli senaryosu) + 18 yaş altı KVKK veli onay kaydı
- [ ] E-postasız öğrenci/veliler için eğitmenin ürettiği tek kullanımlık **Şifre Sıfırlama Kodu** akışı

**Bitiş Kriteri (DoD):** Aynı öğrenci 2 ayrı eğitmenin davetini, aynı veli 2 çocuğun davetini tek hesapla kabul edip çalışma alanı değiştirebiliyor; WhatsApp bot `GET` simülasyonu daveti tüketmiyor; rate-limit 11. hatalı denemeyi engelliyor.

---

## Faz 2 — Tekrarlayan Takvim, Grup Dersi, Hızlı Yoklama ve Konu Takibi *(~1.5 Hafta)*
**Hedef:** Günlük veri girişini 3 dakikanın altına indiren tekrarlayan ders/koçluk takvimi, birebir + grup yoklaması, şifreli özel notlar ve müfredat konu ilerlemesi.
- [ ] `lesson_series`, `lesson_sessions`, `lesson_session_attendees`, `curriculum_topics` (LGS/TYT/AYT/YDT konu tohum verisi) ve `student_topic_progress` tabloları (bileşik FK + RLS)
- [ ] Tekil seans ve **Haftalık Tekrarlayan Seri** oluşturma, tek seans / "bu ve sonraki seanslar" güncelleme-iptal, çakışma uyarısı ve `rescheduled` seans zincirleme
- [ ] Birebir ve 1–6 kişilik küçük grup yoklaması + **"Bugünkü Seanslar — Hızlı Toplu Yoklama"** ekranı + yoklama değişimlerinde `audit_logs` kaydı
- [ ] Ders kaydı formu: konu seçimi (konu ilerlemesini otomatik güncelleme), `public_note` ve AES-256-GCM şifreli `private_note` (KVKK sağlık verisi uyarısıyla)
- [ ] Öğrenci ve veli panellerinde mobil-uyumlu salt okunur takvim, ders özetleri ve ders bazlı **konu bitirme yüzdesi**

**Bitiş Kriteri (DoD):** 16 haftalık tekrarlayan grup/birebir ders serisi saniyeler içinde kuruluyor; `private_note` veritabanında şifreli ve öğrenci/veli SQL sorguları ile API yanıtlarında sıfır sızıntı testi geçiyor.

---

## Faz 3 — Haftalık Veli Özeti (Çekirdek Dilim) ve Toplu WhatsApp Kuyruğu *(~1 Hafta)*
**Hedef:** Değer önerisinin merkezindeki Haftalık Veli Özeti ve "Pazar Akşamı Toplu Gönderim Kuyruğu"nun erken fazda uçtan uca çalışır hale gelmesi.
- [ ] `src/domain/summary/` özet derleyici, `Europe/Istanbul` hafta sınırı dönüştürücüsü, 1.400 karakter bütçeli `wa.me` kısaltıcısı ve birim testleri
- [ ] `weekly_summaries` tablosu (`draft` / `published`, `whatsapp_opened_at`) + RLS
- [ ] Tekil öğrenci haftalık özet önizleme, eğitmenin metni düzenleyebilmesi, taslak kaydetme ve yayınlama
- [ ] **"Toplu Özet Kuyruğu (Pazar Akşamı Modu)"**: Tüm aktif öğrencileri sırayla onaylama, pano yedekli **"Metni Kopyala"** ve **"WhatsApp'ta Aç → Sonraki Öğrenci"** akışı
- [ ] Veli panelinde yayınlanmış haftalık özetler arşivi

**Bitiş Kriteri (DoD):** 20 öğrencilik test verisinde tüm haftalık özetler tek kuyruk ekranından üretilip Türkçe karakter bozulması veya URL kesilmesi olmadan `wa.me` ile açılabiliyor; `draft` özetler veli panelinde görünmüyor.

---

## Faz 4 — Ödev Takibi, Koçluk Çalışma Planı ve Günlük Soru Girişi *(~1 Hafta)*
**Hedef:** Hem özel ders ödevlerinin hem de eğitim koçluğu haftalık çalışma/soru hedeflerinin devreye alınması ve Faz 3'teki haftalık özete otomatik bağlanması.
- [ ] `homeworks`, `study_tasks`, `daily_question_logs` tabloları (bileşik FK + RLS) ve `src/domain/coaching/` uyum hesaplama testleri
- [ ] Eğitmen için tekil ve **çoklu öğrenciye toplu ödev atama**, geciken (`assigned` + `due_date < bugün`) ödevleri öne çıkarma ve hızlı değerlendirme
- [ ] Eğitmen için haftalık çalışma/soru hedefi oluşturma ve **"Geçen Haftanın Planını Kopyala"** aksiyonu
- [ ] Öğrenci mobil panelinde ödevi "Tamamladım" (`submitted`) işaretleme, çalışma görevini tikleme ve **10 saniyelik günlük soru çözüm girişi**
- [ ] Haftalık veli özetine ödev ve çözülen soru/hedef uyum bölümünün otomatik dahil edilmesi

**Bitiş Kriteri (DoD):** Toplu ödev ve haftalık çalışma planı tüm rollerde izolasyon kurallarına uygun çalışıyor; girilen soru sayıları ve ödev durumları haftalık veli özetine hatasız yansıyor.

---

## Faz 5 — YKS (TYT / AYT / YDT) & LGS Denemeleri, Bildirimler ve Yayına Çıkış *(~1.5 Hafta)*
**Hedef:** Versiyonlu sınav net motoru, Web Push + E-posta bildirimleri, Playwright E2E testleri ve yedekli/izlemeli üretim dağıtımı.
- [ ] `src/domain/exams/` net hesaplama motoru ve %100 kapsamlı birim testleri: **LGS**, **TYT (Hızlı + Alt Branş)**, **AYT (`exam_track` filtreli)** ve **YDT (80 soru)**
- [ ] `mock_exams`, `mock_exam_scores`, `push_subscriptions` tabloları + RLS
- [ ] Masaüstünde tablo, mobilde sayısal tuş takımlı hızlı deneme giriş ekranı (eğitmen girişi + öğrencinin kendi girişini eğitmenin onaylama akışı)
- [ ] Öğrenci ve veli panelinde toplam/ders bazlı net gelişim grafikleri ve deneme verisinin haftalık özete bağlanması
- [ ] PWA Service Worker + Web Push ve E-posta bildirimleri (yeni ödev/plan, yaklaşan son teslim, yayınlanan haftalık özet, devamsızlık)
- [ ] Playwright E2E kritik yol testleri (kayıt → öğrenci → davet → tekrarlayan ders → soru/ödev → deneme → WhatsApp özeti → çapraz tenant erişim engeli)
- [ ] `docker-compose.prod.yml` (Caddy TLS + Next.js standalone + kapalı ağ Postgres + günlük şifreli `pg_dump` yedekleme betiği ve geri yükleme testi + `/api/health` + Sentry)

**Bitiş Kriteri (DoD):** Tüm birim, RLS izolasyon ve Playwright E2E testleri yeşil; `next build` hatasız; şifreli yedek alınıp temiz veritabanına başarıyla geri yüklenmiş; KVKK metinleri ve üretim ortam değişkenleri doğrulanmış.

---

## Risk Kaydı ve Azaltma Planı

| Risk | Etki | Olasılık | Azaltma Aksiyomu |
|---|---|---|---|
| Eğitmenlerin günlük veri girişini zahmetli bulup bırakması | Çok Yüksek | Orta | Faz 1'de CSV aktarım, Faz 2'de tekrarlayan ders serisi + tek tık toplu yoklama, Faz 3'te Pazar akşamı toplu özet kuyruğu zorunlu tutuldu. |
| Sezon ortası (Ocak–Mart) araç değiştirme direnci | Yüksek | Yüksek | Ücretsiz 3 öğrenci paketi + 5 dakikada kurulum; Faz 0–2 sürerken paralel olarak 10 öğretmen/koç ile erken prototip doğrulaması yapılması. |
| Öğrenci/velinin uygulamaya geri dönmemesi | Orta | Orta | PWA ana ekrana ekleme istemi + Web Push/E-posta bildirimleri + veli panelinde WhatsApp'ta olmayan görsel net/konu grafikleri. |
| Çapraz tenant veri sızıntısı veya `private_note` ifşası | Çok Yüksek | Düşük | Uygulama guard'ına ek olarak PostgreSQL Bileşik FK + RLS + AES-256-GCM sütun şifreleme + her fazda otomatik sızıntı testi. |
| Sunucu disk arızası ile veri kaybı | Çok Yüksek | Düşük | Günlük şifreli harici S3 yedeği + yayın öncesi zorunlu geri yükleme tatbikatı. |
| KVKK 18 yaş altı veri işleme ve yurt dışı sunucu riski | Yüksek | Orta | Veli açık rıza kaydı (`consent_logs`), Türkiye içi VPS önceliği veya AB sunucusu için KVKK md. 9 standart sözleşme kontrol listesi. |
