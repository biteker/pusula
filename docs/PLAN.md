# Pusula — Uygulama Planı (PLAN)

**Sürüm:** v2.0 (Kişisel Aile Sürümü — 7. Sınıftan LGS'ye)  
**Tarih:** 2026-12-29  
**Durum:** Tamamlandı (Faz 0–5 Teslim Edildi)

Her faz sonunda uygulama çalışır, tip kontrolü (`tsc --noEmit`) ve ilgili fazın `Vitest` otomatik testleri geçmiş halde teslim edilir. Tüm ekranlar telefon ve tablette uygulama hissi verecek şekilde **mobile-first (PWA)** tasarımla geliştirilir.

---

## Faz 0 — Proje İskeleti, PWA Kabuğu, Veritabanı ve 3 Sabit Aile Hesabı
**Hedef:** Çalışan Next.js + Drizzle + Better Auth (`username` plugin, kapalı kayıt) + Vitest + Tailwind/shadcn/ui çekirdeği ve `baba` / `kizim` / `anne` hesaplarıyla rol bazlı giriş.
- [x] Next.js (App Router, TypeScript, `output: 'standalone'`) kurulumu, PWA `manifest.ts` bildirimi ve `src/domain/`, `src/db/`, `src/server/services/`, `scripts/` klasör yapısının oluşturulması
- [x] `Vitest` ve `Zod` kurulumu; `src/domain/time/` (`Europe/Istanbul` gün/hafta yardımcıları) ve `src/domain/rbac/` (`coach`, `student`, `viewer` yetki kuralları + birim testleri)
- [x] Yerel Docker PostgreSQL bağlantısı, Drizzle ORM + Drizzle Kit kurulumu ve `/api/health` sağlık kontrolü ucu
- [x] Çekirdek şema (`users` + `role` + `username`, `sessions`, `accounts`, `verifications`, `app_settings`) ve ilk migration
- [x] Better Auth entegrasyonu (açık kayıt kapalı, 90 günlük oturum), IP rate-limit korumalı sade `/login` ekranı ve `requireAuth()` oturum koruyucusu
- [x] `pnpm db:seed` ile 3 sabit aile hesabının (`baba`, `kizim`, `anne`) ve varsayılan `GRADE_7` (7. Sınıf) ayarlarının oluşturulması + Baba için **Ayarlar** ekranı (aktif dönem seçimi, haftalık soru hedefi ve aile şifrelerini değiştirme)
- [x] Telefon/tablet uyumlu alt navigasyon (Bottom Tab Bar) ve masaüstü yan menü kabuğu

**Bitiş Kriteri (DoD):** `baba`, `kizim` ve `anne` kendi kullanıcı adlarıyla giriş yapabiliyor; dışarıdan yeni kayıt açılamıyor; `viewer` ayar değiştiremiyor; `tsc --noEmit` ve `vitest run` temiz geçiyor.

---

## Faz 1 — 7. Sınıf (Maarif Modeli) & 8. Sınıf LGS Müfredat Haritası ve Matematik Ustalığı
**Hedef:** 7. sınıf ve 8. sınıf LGS konularının hazır gelmesi ve özellikle Matematikte 3 aşamalı ustalık (*Konuyu Kavradı → Klasik Soru → Yeni Nesil*) takibi.
- [x] `src/domain/curriculum/` altında 6 branş sabitleri, **7. Sınıf (Türkiye Yüzyılı Maarif Modeli)** ve **8. Sınıf LGS** varsayılan konu ağacı veri seti + Matematik 3 aşamalı ustalık durum türetici ve birim testleri
- [x] `topics` tablosu + migration ve `pnpm db:seed` içine hazır müfredat tohumlamasının eklenmesi
- [x] **Konular** ekranı: Dönem (`7. Sınıf` / `8. Sınıf LGS`) ve branş sekmeleri, branş bazlı ilerleme yüzdesi çubukları
- [x] Matematik konularında tek tıkla 3 basamaklı ustalık işaretleme (*Konu · Klasik · Yeni Nesil*), diğer branşlarda durum seçimi, **"Tekrar Gerekli"** bayrağı, yeni konu ekleme/düzenleme ve yalnızca Babaya görünür `coach_note` alanı
- [x] `student` ve `viewer` rollerinde salt-okunur müfredat görünümü ve `coach_note` gizlilik testi

**Bitiş Kriteri (DoD):** 7. ve 8. sınıf konuları hazır listeleniyor; Baba Matematik ustalık adımlarını güncellediğinde ilerleme çubukları anında güncelleniyor; `coach_note` öğrenci ve izleyiciye sızmıyor.

---

## Faz 2 — Haftalık Çalışma Planı, Kaynak Kitap Rafı, Soru Sayacı ve Birlikte Çalışma Masası
**Hedef:** Günlük/haftalık pozitif görev takibi, çözülen soru hacminin birikmesi ve Baba–Kız ders seansı kayıtları.
- [x] `resources`, `study_tasks` ve `coaching_sessions` tabloları + migration
- [x] **Kaynak Kitap Rafı** yönetimi (kitap ekleme, aktif/pasif yapma)
- [x] **Haftalık Çalışma Planı** ekranı: Günlük görev atama, Kızımın tek dokunuşla görevi tamamlaması (`done`) + çözdüğü soru ve doğru/yanlış sayısını girmesi, yapılamayan görevi suçlayıcı etiket olmadan başka güne kaydırma (`moved`)
- [x] Haftalık toplam çözülen soru sayacı ve ders bazlı soru dağılım halkası/çubuğu
- [x] **Birlikte Çalışma Masası (`dersler`)** ekranı: Baba–Kız Matematik dersi / koçluk seansı kaydı, aileye açık pozitif özet (`shared_summary`), bir sonraki ders hedefi (`next_step_note`) ve yalnızca Babaya özel gözlem notu (`coach_private_note`)
- [x] Servis katmanı RBAC ve `coach_private_note` SQL izolasyon testleri

**Bitiş Kriteri (DoD):** Baba görev ve ders kaydı girebiliyor; Kızım görev tamamlayıp soru sayısını işleyebiliyor; Anne (`viewer`) tüm planı ve açık ders özetlerini salt-okunur izleyebiliyor.

---

## Faz 3 — Fotoğraflı Soru Kutusu ("Babama Soracağım") & Yanlış Defteri
**Hedef:** Kızımın takıldığı soruyu kamerayla saniyeler içinde göndermesi, birlikte çözüm kaydı ve aralıklı tekrarlı Yanlış Defteri döngüsü.
- [x] `src/domain/questions/` soru durum geçişleri (`ask_dad` → `solved` → `retry_scheduled` → `mastered`) ve tekrar tarihi yardımcıları + birim testleri
- [x] `question_cards` tablosu + migration
- [x] `src/server/storage.ts` güvenli yerel disk depolama servisi (magic-byte MIME kontrolü, 5 MB limit, path traversal koruması) ve oturum korumalı `/api/uploads` + `/api/uploads/[...path]` uçları
- [x] İstemci tarafı Canvas görsel küçültme/sıkıştırma (`max 1600px`, WebP/JPEG) destekli mobil kamera/galeri yükleme bileşeni
- [x] **Sorular** ekranı:
  - *"Babama Soracağım"* kuyruğu ve masa/tablet için tam ekran büyütülebilir soru inceleme görünümü
  - Baba için *"Birlikte Çözdük"* işaretleme, çözüm püf noktası + opsiyonel kağıt çözüm fotoğrafı ekleme ve *"7 / 14 / 30 gün sonra Yanlış Defterinde tekrar sor"* planlayıcısı
  - Kızım için vakti gelen Yanlış Defteri sorularında çözüm ipucunu gizleyen **"Tekrar Dene"** kartı ve *"Tek Başına Çözdüm!"* aksiyonu

**Bitiş Kriteri (DoD):** Telefondan çekilen soru fotoğrafı sıkıştırılarak kaydediliyor, oturumsuz dış erişime kapalı sunuluyor ve Yanlış Defteri tekrar döngüsü uçtan uca çalışıyor.

---

## Faz 4 — 7. Sınıf / Genel LGS / Branş Denemeleri ve "Neden Kaçtı?" Hata Radarı
**Hedef:** 7. sınıf esnek denemelerin, 90 soruluk LGS denemelerinin ve Matematik branş denemelerinin takibi ile hata nedeni teşhisi.
- [x] `src/domain/exams/` altında `D - Y/3` net motoru, `FULL_LGS` (90 soru), `GRADE7_TRIAL` (75/90 veya özel soru sayılı) ve `BRANCH_TRIAL` (tek ders) şablonları + Hata Radarı toplulaştırma fonksiyonları ve birim testleri
- [x] `mock_exams`, `mock_exam_scores` ve `exam_mistakes` tabloları + migration
- [x] Hızlı deneme giriş/düzenleme formu (Baba tümünü, Kızım yalnızca kendi eklediğini düzenleyebilir)
- [x] Deneme yanlışlarına konu ve hata nedeni (*Konu Eksiği, Yeni Nesil Muhakeme, İşlem/Dikkat Hatası, Soru Kökü, Süre*) ekleme + tek adımda fotoğraflı soruyu Yanlış Defteri'ne bağlama
- [x] Deneme geçmişi tablosu, toplam/Matematik net gelişim grafiği ve **"Matematik Hata Radarı"** özet kartı

**Bitiş Kriteri (DoD):** Tüm deneme formatlarında netler ve soru sınırları %100 doğru doğrulanıyor; Hata Radarı en çok net kaçan konuları ve hata nedenlerini doğru raporluyor.

---

## Faz 5 — Rol Bazlı Ana Ekranlar (Kokpitler), Demo Verisi ve Hetzner Docker Paketi
**Hedef:** Baba, Kızım ve Anne için özel tasarlanmış günlük ana ekranların tamamlanması ve tek komutla sunucuya kurulabilir hale getirilmesi.
- [x] **Baba (Koç) Ana Ekranı:** Bekleyen *"Babama Soracağım"* soruları, haftalık plan/soru özeti, `"Tekrar Gerekli"` konular, son dersin *"Bir sonraki adım"* hatırlatıcısı ve Matematik Hata Radarı
- [x] **Kızım (Öğrenci) Ana Ekranı:** *"Bugünkü Planım"*, büyük **"Kamerayla Soru Sor"** aksiyonu, bugün tekrar denenecek Yanlış Defteri soruları ve haftalık soru hedefi halkası
- [x] **Anne (İzleyici) Ana Ekranı:** Sade ve huzurlu haftalık çalışma/soru özeti, son birlikte çalışma notları (`shared_summary`), konu ilerleme yüzdeleri ve net gelişim grafiği
- [x] Zengin örnek veri seçeneği (`pnpm db:seed --demo`) ve uçtan uca RBAC / gizlilik / dosya güvenliği test paketi
- [x] `.env.example`, çok aşamalı `Dockerfile`, kalıcı `postgres_data` + `uploads_data` volume'lu `docker-compose.prod.yml`, `next build` doğrulaması ve tek komutluk yedekleme (`pg_dump` + `uploads`) rehberi

**Bitiş Kriteri (DoD):** Üç aile rolünün tamamı uçtan uca test edilmiş, `vitest run` ve `next build` hatasız geçmiş, yerel veya Hetzner Docker üzerinde çalışmaya hazır teslim edilmiş durumda.
