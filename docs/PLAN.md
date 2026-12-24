# Pusula — Uygulama Planı (PLAN)

**Sürüm:** v1.0  
**Tarih:** 2026-12-24  
**Durum:** Onay Bekliyor

Her faz sonunda uygulama çalışır, tip kontrolü (`tsc --noEmit`) ve doğrulama kontrolleri geçmiş halde teslim edilir.

---

## Faz 0 — Proje İskeleti, Veritabanı ve Auth Altyapısı
**Hedef:** Çalışan Next.js + Drizzle + Better Auth + Tailwind/shadcn/ui çekirdeği ve doğrulanmış yerel Docker PostgreSQL bağlantısı.
- [ ] Next.js (App Router, TypeScript) kurulumu ve `src/domain/`, `src/db/`, `src/server/` klasör yapısının oluşturulması
- [ ] Tailwind CSS + shadcn/ui temel bileşen kurulumu
- [ ] Yerel Docker PostgreSQL üzerinde `pusula` veritabanı bağlantısı, Drizzle ORM + Drizzle Kit yapılandırması
- [ ] Çekirdek şema (`users`, `sessions`, `accounts`, `verifications`, `tenants`, `tenant_memberships`) + ilk migration
- [ ] Better Auth entegrasyonu (`/api/auth/[...all]`), öğretmen/koç kayıt (`/register`) ve giriş (`/login`) akışı
- [ ] `requireAuthContext()` tenant + RBAC koruyucu katmanı

**Bitiş Kriteri (DoD):** Öğretmen/koç kayıt olup kendi `tenantId`'si ile giriş yapabiliyor, oturumsuz istekler `/login`'e yönleniyor, migration yerel Docker Postgres'te temiz çalışıyor.

---

## Faz 1 — Öğrenci/Veli Yönetimi ve Tek Kullanımlık Davet Sistemi
**Hedef:** Öğretmenin öğrenci oluşturabilmesi; öğrenci ve velinin tek kullanımlık kod/link ile şifre belirleyerek kendi izole paneline girebilmesi.
- [ ] `students`, `parent_students`, `invites` tabloları ve migration
- [ ] Öğretmen panelinde öğrenci oluşturma, listeleme, düzenleme ve arşivleme
- [ ] Tek kullanımlık davet linki ve kısa kod üretme, kopyalama ve iptal etme (hash tabanlı saklama + 72 saat geçerlilik)
- [ ] `/invite` ve `/invite/[token]` aktivasyon akışı (atomik transaction + şifre belirleme + otomatik oturum açma)
- [ ] Rol bazlı ana yönlendirme: `coach`/`tutor`, `student` ve `parent` panelleri

**Bitiş Kriteri (DoD):** Öğretmen öğrenci açıp veli/öğrenci daveti üretir; davet 1 kez kullanılır, 2. denemede reddedilir; öğrenci ve veli yalnızca kendi yetkili verilerini görür.

---

## Faz 2 — Takvim, Yoklama ve Ders Kaydı
**Hedef:** Ders/koçluk seanslarının planlanması, yoklama takibi ve gizli/açık ders notlarının yönetimi.
- [ ] `lesson_sessions` tablosu ve migration
- [ ] Haftalık/günlük takvim görünümü ve yeni seans planlama formu
- [ ] Hızlı yoklama durumu güncelleme (`planned`, `attended`, `absent`, `rescheduled`, `cancelled`)
- [ ] Ders kaydı ekranı: işlenen konu, görünür özet not (`public_note`) ve yalnızca öğretmene özel not (`private_note`)
- [ ] Öğrenci ve veli panellerinde salt okunur takvim ve ders kaydı görünümü (`private_note` SQL seviyesinde hariç)

**Bitiş Kriteri (DoD):** Öğretmen ders planlayıp yoklama ve ders kaydı girebiliyor; öğrenci/veli yalnızca izinli alanları görüyor, `private_note` hiçbir yanıt/HTML içinde yer almıyor.

---

## Faz 3 — Ödev Takibi
**Hedef:** Ödev atama, öğrencinin tamamlama bildirimi ve öğretmenin değerlendirme akışı.
- [ ] `homeworks` tablosu ve migration
- [ ] Öğretmen/koç ödev atama, filtreleme (öğrenci/durum/tarih) ve değerlendirme (`completed`, `incomplete`, `missed`)
- [ ] Öğrenci panelinde ödev listesi ve "Tamamladım" (`submitted`) aksiyonu
- [ ] Veli panelinde bağlı öğrencinin ödev takip listesi

**Bitiş Kriteri (DoD):** Ödev yaşam döngüsü (`assigned` → `submitted` → `completed`/`incomplete`/`missed`) tüm rollerde izolasyon kurallarına uygun çalışıyor.

---

## Faz 4 — YKS / LGS Deneme Netleri
**Hedef:** LGS, TYT ve AYT denemelerinin ders bazlı kaydı, otomatik net hesabı ve gelişim takibi.
- [ ] `src/domain/exams/` saf TypeScript net hesaplama motoru ve birim testleri (LGS 3Y=1D, TYT/AYT 4Y=1D, soru sınırı doğrulamaları)
- [ ] `mock_exams` ve `mock_exam_scores` tabloları + migration
- [ ] Sınav türüne göre dinamik ders tablosu ile hızlı deneme giriş formu (öğretmen/koç ve öğrenci)
- [ ] Öğrenci profili ve veli/öğrenci panelinde deneme geçmişi tablosu + net gelişim grafiği

**Bitiş Kriteri (DoD):** Net hesaplama testleri %100 geçiyor; hatalı soru sayıları engelleniyor; öğretmen, öğrenci ve veli net gelişimini hatasız görüyor.

---

## Faz 5 — Haftalık Veli Özeti + Tek Tıkla WhatsApp Metni + Yayına Hazırlık
**Hedef:** Haftalık veli özetinin otomatik derlenmesi, kaydedilmesi, tek tıkla WhatsApp paylaşımı ve Hetzner dağıtım hazırlığı.
- [ ] `src/domain/summary/` haftalık özet derleyici ve WhatsApp metin/link üretici + birim testleri
- [ ] `weekly_summaries` tablosu ve migration
- [ ] Öğretmen panelinde öğrenci + hafta seçimi → otomatik önizleme → öğretmen notu ekleme → kaydetme
- [ ] Tek tıkla **"Metni Kopyala"** ve **"WhatsApp'ta Aç" (`wa.me`)** butonları
- [ ] Veli panelinde geçmiş haftalık özetler görünümü
- [ ] Güvenlik ve çoklu kiracı izolasyon kontrolü (çapraz tenant erişim testi, `private_note` sızıntı testi)
- [ ] `.env.example`, production build (`next build`) ve Hetzner Docker Postgres geçiş notları

**Bitiş Kriteri (DoD):** Uçtan uca tüm 5 modül çalışıyor, çapraz tenant erişim testleri geçiyor ve production build hatasız alınıyor.
