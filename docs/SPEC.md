# Pusula — Teknik Spesifikasyon (SPEC)

**Sürüm:** v2.0 (Kişisel Aile Sürümü)  
**Tarih:** 2026-12-29  
**Durum:** Uygulandı (v2.0)

---

## 1. Kesinleşen Teknoloji Yığını

| Katman | Karar | Notlar |
|---|---|---|
| Çekirdek | Next.js (App Router, TypeScript) | Tek repo, `output: 'standalone'` (Docker uyumlu), PWA (`manifest.webmanifest`) |
| Veritabanı | PostgreSQL | Yerel Docker Postgres; Hetzner Docker Postgres'e `DATABASE_URL` ile taşınır |
| ORM & Migration | Drizzle ORM + Drizzle Kit | SQL-first, tip güvenli, `tenant_id` içermeyen yalın tek aile şeması |
| Kimlik Doğrulama | Better Auth (`username` plugin) | Açık kayıt kapalı (`disableSignUp: true`); yalnızca 3 sabit aile hesabı (`baba`, `kizim`, `anne`) ve uzun süreli oturum |
| Görsel Depolama | Yerel Disk / Docker Volume (`UPLOAD_DIR`) | İstemcide Canvas ile WebP/JPEG sıkıştırma + sunucuda oturum korumalı `/api/uploads/[...path]` |
| Doğrulama & Test | Zod + Vitest | Paylaşılan Zod şemaları (`src/domain/validation/`) ve birim/entegrasyon testleri |
| UI | Tailwind CSS + shadcn/ui | **Mobile-first** (telefon ve tablet odaklı alt navigasyon), Türkçe arayüz |

---

## 2. Klasör Mimarisi ve Katman Kuralları
```text
pusula/
├── docs/
│   ├── PRD.md
│   ├── SPEC.md
│   └── PLAN.md
├── drizzle/                  # Üretilen SQL migration dosyaları
├── scripts/
│   └── seed.ts               # 3 aile hesabı + 7. Sınıf (Maarif) & 8. Sınıf LGS konu ağacı tohumlama
├── src/
│   ├── app/
│   │   ├── manifest.ts       # Mobil/tablet "Ana Ekrana Ekle" PWA bildirimi
│   │   ├── (auth)/
│   │   │   └── login/        # Kullanıcı adı + şifre ile sade aile girişi
│   │   ├── (app)/            # Oturum korumalı mobile-first uygulama ekranları
│   │   │   ├── page.tsx      # Role göre (Baba / Kızım / Anne) dinamik ana ekran
│   │   │   ├── plan/         # Haftalık çalışma planı, kaynak kitaplar ve soru sayacı
│   │   │   ├── sorular/      # "Babama Soracağım" kutusu & Yanlış Defteri (kamera destekli)
│   │   │   ├── konular/      # 7. Sınıf & 8. Sınıf LGS müfredatı + 3 aşamalı Matematik ustalığı
│   │   │   ├── dersler/      # Birlikte Çalışma Masası (Baba-Kız ders ve koçluk kayıtları)
│   │   │   ├── denemeler/    # Genel LGS, 7. Sınıf ve Branş denemeleri + Hata Radarı
│   │   │   └── ayarlar/      # Aktif dönem (7. Sınıf / Yaz Kampı / 8. Sınıf), hedefler ve şifre yönetimi
│   │   └── api/
│   │       ├── auth/[...all]/route.ts     # Better Auth handler
│   │       ├── uploads/route.ts           # Soru/çözüm fotoğrafı yükleme ucu (POST)
│   │       ├── uploads/[...path]/route.ts # Oturum korumalı görsel okuma ucu (GET)
│   │       └── health/route.ts            # Docker sağlık kontrolü ucu
│   ├── components/
│   │   ├── ui/               # shadcn/ui bileşenleri
│   │   └── ...               # Alan bileşenleri (kamera yükleyici, konu kartı, soru büyüteci, grafikler)
│   ├── db/
│   │   ├── index.ts          # PostgreSQL havuzu (pg) + Drizzle istemcisi
│   │   └── schema/           # Modüler Drizzle tablo tanımları
│   ├── domain/               # SAF TYPESCRIPT — React/Next/Drizzle/Node bağımlılığı YOK
│   │   ├── curriculum/       # 6 branş sabitleri, 7. ve 8. sınıf varsayılan konu/tema veri seti, ustalık hesabı
│   │   ├── exams/            # LGS & 7. Sınıf & Branş deneme şablonları, D - Y/3 net motoru, hata radarı özeti
│   │   ├── questions/        # Soru kutusu & Yanlış Defteri durum geçişleri ve tekrar tarihi hesaplayıcıları
│   │   ├── rbac/             # 'coach' | 'student' | 'viewer' rol yetki matrisi
│   │   ├── time/             # Europe/Istanbul gün ve Pazartesi-Pazar hafta sınırı hesaplayıcıları
│   │   └── validation/       # Ortak Zod şemaları
│   └── server/
│       ├── auth.ts           # Better Auth yapılandırması (kayıt kapalı, uzun süreli cookie)
│       ├── session.ts        # requireAuth(allowedRoles?) oturum ve rol doğrulayıcı
│       ├── storage.ts        # Güvenli yerel dosya yazma/okuma/silme servisi (UPLOAD_DIR)
│       └── services/         # Tüm Drizzle sorgularını barındıran iş servisleri
├── Dockerfile
├── docker-compose.prod.yml
├── drizzle.config.ts
├── vitest.config.ts
├── .env.example
└── package.json
```

> **Mimari Kurallar:**
> 1. `src/domain/` altındaki hiçbir dosya `next/*`, `react`, `drizzle-orm` veya `node:*` import edemez.
> 2. **İnce Handler Kuralı:** Server Component, Server Action veya API Route içinde doğrudan `db.*` sorgusu yazılmaz; tüm veri erişimi ve rol/gizlilik filtrelemesi `src/server/services/` katmanından geçer.

---

## 3. Veritabanı Şeması, Bileşik Anahtarlar ve RLS (PostgreSQL + Drizzle)

### 3.1. Temel Kurallar
- Tek ailelik özel sistem olduğu için `tenants`, `invites`, `password_resets` tabloları ve `tenant_id` sütunları **yoktur**.
- Tüm iş tablolarında birincil anahtarlar `uuid` (`defaultRandom()`).
- Zaman damgaları `timestamptz` (UTC) saklanır; gün ve hafta hesaplamaları **`Europe/Istanbul` (`UTC+03:00`)** saat dilimine göre yapılır.

### 3.2. Sabit Enum Tanımları
- `user_role`: `'coach' | 'student' | 'viewer'`
- `study_period`: `'GRADE_7' | 'SUMMER_7_TO_8' | 'GRADE_8_LGS'`
- `subject_code`: `'MAT' | 'FEN' | 'TUR' | 'SOS_INK' | 'DIN' | 'ING'`
- `topic_status`: `'not_started' | 'in_progress' | 'mastered'`
- `task_type`: `'topic_study' | 'question_practice' | 'reading_paragraph' | 'exam_review'`
- `task_status`: `'pending' | 'done' | 'moved'`
- `question_card_status`: `'ask_dad' | 'solved' | 'retry_scheduled' | 'mastered'`
- `session_type`: `'math_lesson' | 'lgs_coaching'`
- `exam_format`: `'FULL_LGS' | 'GRADE7_TRIAL' | 'BRANCH_TRIAL'`
- `mistake_reason`: `'concept_gap' | 'reasoning_new_gen' | 'careless_calculation' | 'misread_question' | 'time_pressure'`

### 3.3. Tablolar

#### A. Kullanıcılar ve Uygulama Ayarları
1. **Better Auth Tabloları (`users`, `sessions`, `accounts`, `verifications`)**
   - `users` tablosu Better Auth standart alanlarına ek olarak:
     - `username` (text, unique, not null — örn. `'baba'`, `'kizim'`, `'anne'`)
     - `display_username` (text)
     - `role` (`user_role`, not null, default `'viewer'`)

2. **`app_settings`** *(Tek satırlık genel çalışma yapılandırması, `id = 'default'`)*
   - `id` (text, PK, default `'default'`)
   - `student_display_name` (text, not null — örn. kızın adı)
   - `active_period` (`study_period`, not null, default `'GRADE_7'`)
   - `target_lgs_date` (date, nullable — örn. `'2028-06-04'`)
   - `show_countdown_to_student` (boolean, not null, default `false` — 7. sınıfta stres yaratmaması için varsayılan kapalı)
   - `weekly_question_goal` (smallint, not null, default `250`)
   - `updated_at` (timestamptz, not null)

#### B. Müfredat ve 3 Aşamalı Matematik Ustalığı
3. **`topics`**
   - `id` (uuid, PK)
   - `period` (`study_period`, not null — `'GRADE_7'` veya `'GRADE_8_LGS'`)
   - `subject_code` (`subject_code`, not null)
   - `theme_title` (text, not null — örn. *"Sayılar ve Nicelikler"*, *"İşlemlerle Cebirsel Düşünme"*)
   - `title` (text, not null — örn. *"Rasyonel Sayılarla Çok Adımlı İşlemler"*, *"Oran ve Orantı"*)
   - `sort_order` (smallint, not null, default `0`)
   - `status` (`topic_status`, not null, default `'not_started'`)
   - `concept_learned` (boolean, not null, default `false` — Matematik Basamak 1: Konuyu Kavradı)
   - `basic_solved` (boolean, not null, default `false` — Matematik Basamak 2: Klasik/Kazanım Çözebiliyor)
   - `new_gen_solved` (boolean, not null, default `false` — Matematik Basamak 3: Yeni Nesil/Muhakeme Çözebiliyor)
   - `needs_review` (boolean, not null, default `false` — Tekrar Gerekli bayrağı)
   - `coach_note` (text, nullable — **yalnızca `coach` görebilir**)
   - `created_at`, `updated_at`
   - Index: `(period, subject_code, sort_order)`

#### C. Kaynak Kitaplar ve Haftalık Çalışma Planı
4. **`resources`**
   - `id` (uuid, PK)
   - `period` (`study_period`, not null)
   - `subject_code` (`subject_code`, not null)
   - `title` (text, not null — örn. *"7. Sınıf Fenomen Matematik Soru Bankası"*)
   - `publisher` (text, nullable)
   - `is_active` (boolean, not null, default `true`)
   - `created_at`

5. **`study_tasks`**
   - `id` (uuid, PK)
   - `scheduled_date` (date, not null)
   - `task_type` (`task_type`, not null)
   - `subject_code` (`subject_code`, not null)
   - `topic_id` (uuid, FK → `topics.id` ON DELETE SET NULL, nullable)
   - `resource_id` (uuid, FK → `resources.id` ON DELETE SET NULL, nullable)
   - `title` (text, not null — örn. *"Oran-Orantı Test 3 ve 4"*)
   - `note` (text, nullable)
   - `target_questions` (smallint, nullable)
   - `status` (`task_status`, not null, default `'pending'`)
   - `solved_questions` (smallint, nullable)
   - `correct_count` (smallint, nullable)
   - `wrong_count` (smallint, nullable)
   - `completed_at` (timestamptz, nullable)
   - `created_by_user_id` (text, FK → `users.id`, not null)
   - `created_at`, `updated_at`
   - Check: `CHECK (target_questions IS NULL OR target_questions >= 0)`
   - Check: `CHECK (solved_questions IS NULL OR solved_questions >= 0)`
   - Index: `(scheduled_date, status)`

#### D. Fotoğraflı Soru Kutusu & Yanlış Defteri
6. **`question_cards`**
   - `id` (uuid, PK)
   - `created_by_user_id` (text, FK → `users.id`, not null)
   - `subject_code` (`subject_code`, not null, default `'MAT'`)
   - `topic_id` (uuid, FK → `topics.id` ON DELETE SET NULL, nullable)
   - `mock_exam_id` (uuid, FK → `mock_exams.id` ON DELETE SET NULL, nullable — denemeden gelen yanlış soruysa bağlantı)
   - `source_label` (text, nullable — örn. *"Fenomen s.84 Soru 7"*)
   - `question_image_path` (text, not null — `UPLOAD_DIR` içindeki göreli yol: `questions/2026-12/<uuid>.webp`)
   - `student_note` (text, nullable — örn. *"Denklemde yüzdeleri birleştiremedim"*)
   - `status` (`question_card_status`, not null, default `'ask_dad'`)
   - `solution_note` (text, nullable — Baba ile çözüldükten sonra yazılan püf noktası)
   - `solution_image_path` (text, nullable — Kağıttaki çözümün fotoğrafı)
   - `next_review_date` (date, nullable — Yanlış Defteri tekrar tarihi)
   - `retry_count` (smallint, not null, default `0`)
   - `last_reviewed_at` (timestamptz, nullable)
   - `created_at`, `updated_at`
   - Index: `(status, next_review_date)` ve `(subject_code, topic_id)`

#### E. Birlikte Çalışma Masası (Baba–Kız Seansları)
7. **`coaching_sessions`**
   - `id` (uuid, PK)
   - `session_date` (date, not null)
   - `duration_minutes` (smallint, nullable)
   - `session_type` (`session_type`, not null)
   - `subject_code` (`subject_code`, not null, default `'MAT'`)
   - `topic_id` (uuid, FK → `topics.id` ON DELETE SET NULL, nullable)
   - `title` (text, not null — örn. *"Doğrusal İlişkiler ve Denklem Kurma Dersi"*)
   - `shared_summary` (text, nullable — Kızım ve Annenin görebildiği pozitif özet)
   - `next_step_note` (text, nullable — *"Bir sonraki dersimizde yeni nesil yüzde problemleri çözeceğiz"*)
   - `coach_private_note` (text, nullable — **yalnızca `coach` görebilir**)
   - `created_at`, `updated_at`
   - Index: `(session_date DESC)`

#### F. 7. Sınıf / LGS Denemeleri ve Hata Radarı
8. **`mock_exams`**
   - `id` (uuid, PK)
   - `entered_by_user_id` (text, FK → `users.id`, not null)
   - `period` (`study_period`, not null)
   - `exam_format` (`exam_format`, not null — `'FULL_LGS' | 'GRADE7_TRIAL' | 'BRANCH_TRIAL'`)
   - `title` (text, not null — örn. *"Özdebir 7. Sınıf Kurumsal-2"* veya *"Matematik Branş Denemesi-4"*)
   - `exam_date` (date, not null)
   - `total_questions` (smallint, not null)
   - `total_correct` (smallint, not null)
   - `total_wrong` (smallint, not null)
   - `total_blank` (smallint, not null)
   - `total_net` (numeric(6,2), not null)
   - `shared_note` (text, nullable)
   - `created_at`, `updated_at`
   - Check: `CHECK (total_correct >= 0 AND total_wrong >= 0 AND total_blank >= 0 AND total_correct + total_wrong + total_blank = total_questions)`
   - Index: `(exam_date DESC)`

9. **`mock_exam_scores`**
   - `id` (uuid, PK)
   - `mock_exam_id` (uuid, FK → `mock_exams.id` ON DELETE CASCADE, not null)
   - `subject_code` (`subject_code`, not null)
   - `max_questions` (smallint, not null)
   - `correct` (smallint, not null)
   - `wrong` (smallint, not null)
   - `blank` (smallint, not null)
   - `net` (numeric(5,2), not null)
   - Check: `CHECK (correct >= 0 AND wrong >= 0 AND blank >= 0 AND correct + wrong + blank = max_questions)`
   - Unique index: `(mock_exam_id, subject_code)`

10. **`exam_mistakes`**
    - `id` (uuid, PK)
    - `mock_exam_id` (uuid, FK → `mock_exams.id` ON DELETE CASCADE, not null)
    - `subject_code` (`subject_code`, not null)
    - `topic_id` (uuid, FK → `topics.id` ON DELETE SET NULL, nullable)
    - `mistake_reason` (`mistake_reason`, not null)
    - `question_count` (smallint, not null, default `1`)
    - `question_card_id` (uuid, FK → `question_cards.id` ON DELETE SET NULL, nullable)
    - `note` (text, nullable)
    - Check: `CHECK (question_count >= 1)`
    - Index: `(subject_code, mistake_reason)` ve `(topic_id)`

20. **`push_subscriptions`** *(PWA Web Push abonelikleri)*
    - `id` (uuid, PK)
    - `user_id` (uuid, FK → `users.id` ON DELETE CASCADE, not null)
    - `endpoint` (text, unique, not null)
    - `p256dh` (text, not null)
    - `auth` (text, not null)
    - `created_at`

## 4. Kimlik Doğrulama, RBAC ve Gizlilik Kuralları

### 4.1. Kapalı Aile Girişi (`Better Auth`)
- Dışarıya açık kullanıcı kaydı (`/register` sayfası ve Better Auth `signUp.email`) **tamamen kapalıdır**.
- `pnpm db:seed` betiği `.env` içindeki başlangıç şifreleriyle (veya güvenli varsayılanlarla) 3 kullanıcıyı idempotent olarak oluşturur:
  1. `baba` (`role: 'coach'`)
  2. `kizim` (`role: 'student'`)
  3. `anne` (`role: 'viewer'`)
- Telefon ve tablette sürekli şifre sorulmaması için oturum süresi (`expiresIn`) **90 gün** olarak yapılandırılır.
- Baba (`coach`), uygulama içi **Ayarlar** ekranından kendisinin, kızının veya annenin şifresini doğrudan güncelleyebilir (e-posta/SMTP gerekmez).
- `/login` uç noktasında brute-force saldırılarına karşı IP bazlı bellek içi rate-limit (15 dakikada maks. 10 başarısız deneme) bulunur.

### 4.2. RBAC Yetki Matrisi
| İşlem / Kaynak | `coach` (Baba) | `student` (Kızım) | `viewer` (Anne) |
|---|---|---|---|
| Dönem, hedef ve aile şifre ayarları | Tam Yetki | Hayır | Hayır |
| Müfredat konuları ve 3 aşamalı Matematik ustalığı güncelleme | Tam Yetki | Salt Okunur | Salt Okunur |
| `topics.coach_note` & `coaching_sessions.coach_private_note` | Okuma / Yazma | **KESİNLİKLE HAYIR** | **KESİNLİKLE HAYIR** |
| Kaynak kitap ve çalışma görevi oluşturma/silme | Tam Yetki | Hayır | Hayır |
| Görevi tamamlama (`done`), soru sayısı girme veya başka güne kaydırma (`moved`) | Evet | Evet | Hayır |
| Görevleri ve haftalık soru hacmini görüntüleme | Evet | Evet | Evet (Salt Okunur) |
| Kamerayla soru fotoğrafı ekleme (`ask_dad`) | Evet | Evet | Hayır |
| Soruya çözüm ekleme ve Yanlış Defteri tekrar tarihi planlama | Evet | Hayır | Hayır |
| Vakti gelen Yanlış Defteri sorusunu "Tekrar Çözdüm" işaretleme | Evet | Evet | Hayır |
| Soru Kutusu & Yanlış Defterini görüntüleme | Evet | Evet | Evet (Salt Okunur) |
| Birlikte Çalışma Seansı (`shared_summary`) okuma | Evet | Evet | Evet (Salt Okunur) |
| Birlikte Çalışma Seansı oluşturma/düzenleme | Evet | Hayır | Hayır |
| Deneme ve hata etiketi ekleme | Evet | Evet | Hayır |
| Deneme düzenleme / silme | Tüm Kayıtlar | Yalnızca kendi eklediği | Hayır |
| Deneme netleri ve Hata Radarını görüntüleme | Evet | Evet | Evet (Salt Okunur) |

> **SQL Projeksiyon Kuralı:** `student` ve `viewer` rollerine hizmet veren servis sorgularında `coach_private_note` ve `topics.coach_note` sütunları `SELECT` listesine dahi alınmaz.

---

## 5. Fotoğraf İşleme ve Güvenli Depolama Mimarisi

1. **İstemci Tarafı Görsel Küçültme (Mobil Kamera Optimizasyonu):**
   - `<input type="file" accept="image/*" capture="environment">` (kamera) ve galeriden seçim olmak üzere iki hızlı buton sunulur.
   - Seçilen fotoğraf tarayıcıda HTML5 Canvas üzerinde uzun kenarı maksimum **`1600px`** olacak şekilde orantılı küçültülür ve `image/webp` (desteklemeyen eski Safari sürümlerinde `image/jpeg`, `quality: 0.82`) formatına dönüştürülür. Böylece 6–10 MB'lık ham kamera çekimleri okunaklılığı bozulmadan **~200–350 KB** seviyesine iner.
2. **Sunucu Tarafı Doğrulama ve Yazma (`src/server/storage.ts`):**
   - Yalnızca `coach` ve `student` rolleri yükleme yapabilir (`viewer` reddedilir).
   - Maksimum dosya boyutu: **`5 MB`**.
   - Dosya uzantısına güvenilmez; ilk baytlardan (magic bytes) yalnızca `image/webp`, `image/jpeg` ve `image/png` kabul edilir.
   - Dosyalar `public/` dışındaki `UPLOAD_DIR` (varsayılan: `./data/uploads`) altında `questions/YYYY-MM/<randomUUID>.<ext>` olarak saklanır.
3. **Oturum Korumalı Sunum (`/api/uploads/[...path]`):**
   - Yalnızca geçerli oturumu olan aile üyelerine (`coach`, `student`, `viewer`) dosya akışı (stream) döner.
   - Path traversal (`..`) girişimleri `path.resolve` sınır kontrolüyle kesin olarak reddedilir.
   - Dosya adları UUID tabanlı değişmez (immutable) olduğu için `Cache-Control: private, max-age=31536000, immutable` başlığıyla tarayıcı önbelleğinden anında açılır.

---

## 6. Deneme Net Motoru ve Müfredat Kuralları (`src/domain/`)

### 6.1. Net Hesaplama (`src/domain/exams/`)
- Tüm 7. sınıf ve 8. sınıf LGS denemelerinde ceza katsayısı **`1/3`**'tür (3 yanlış 1 doğruyu götürür):
  - Ders bazlı doğrulama: `correct >= 0`, `wrong >= 0`, `correct + wrong <= maxQuestions`, `blank = maxQuestions - correct - wrong`.
  - Ders neti: `net = round2(correct - wrong / 3)`.
  - Sınav toplam neti: `totalNet = round2(totalCorrect - totalWrong / 3)`.
- **Şablon Varsayılanları:**
  - `FULL_LGS` (90 Soru): `TUR` (20), `SOS_INK` (10), `DIN` (10), `ING` (10), `MAT` (20), `FEN` (20).
  - `GRADE7_TRIAL` (Varsayılan 90 veya 75 Soru hızlı seçici): Kullanıcı tek tıkla *"90 Soruluk Şablon (20/10/10/10/20/20)"* veya *"75 Soruluk 7. Sınıf Şablonu (15/10/10/10/15/15)"* seçebilir ya da ders bazlı soru üst sınırını (`max_questions`) serbestçe değiştirebilir.
  - `BRANCH_TRIAL` (Tek Ders): Seçilen tek ders (varsayılan `MAT`, soru sayısı varsayılan `20`, düzenlenebilir).

### 6.2. Matematik 3 Aşamalı Ustalık Otomasyonu (`src/domain/curriculum/`)
- Matematik konularında `concept_learned`, `basic_solved`, `new_gen_solved` bayraklarına göre `topics.status` otomatik türetilir:
  - Üçü de `false` → `not_started`
  - En az biri `true`, ancak `new_gen_solved === false` → `in_progress`
  - Üçü de `true` → `mastered`

---

## 7. Ortam Değişkenleri, Dağıtım ve Yedekleme (Yerel → Hetzner Docker)

### 8.1. Performans ve Kullanılabilirlik Hedefleri
- Ana panel ve günlük yoklama ekranı sunucu yanıt süresi (p95): **< 300 ms** (tek VPS, 500 aktif eğitmen / 10.000 öğrenci ölçeğinde).
- Mobil öncelikli arayüz: **360px** genişlikten itibaren tüm formlar tek elle kullanılabilir; deneme girişi masaüstünde tablo, mobilde akordeon/sayısal tuş takımı (`inputMode="numeric"`) olarak açılır.

### 8.2. Ortam Değişkenleri (`.env.example`)
```env
DATABASE_URL="postgresql://<user>:<password>@<host>:<port>/pusula"
BETTER_AUTH_SECRET="<32+ karakter rastgele gizli anahtar>"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
UPLOAD_DIR="./data/uploads"

# İlk kurulum (pnpm db:seed) başlangıç bilgileri
SEED_COACH_PASSWORD="<güçlü-şifre>"
SEED_STUDENT_PASSWORD="<kolay-hatırlanır-şifre>"
SEED_VIEWER_PASSWORD="<kolay-hatırlanır-şifre>"
SEED_STUDENT_NAME="Kızım"
```

- **Hetzner Docker Dağıtımı (`docker-compose.prod.yml`):**
  - `app` (Next.js standalone) + `db` (PostgreSQL 16) konteynerleri.
  - İki kalıcı volume bağlanır: `postgres_data` (`/var/lib/postgresql/data`) ve `uploads_data` (`/app/data/uploads`).
  - **Tek Komutluk Aile Yedeği:** Günlük cron ile `pg_dump` çıktısı ve `uploads_data` dizini sıkıştırılarak yedeklenir; böylece 7. sınıftan LGS'ye kadar biriken tüm soru fotoğrafları ve veriler güvende kalır.
