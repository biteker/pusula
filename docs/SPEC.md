# Pusula — Teknik Spesifikasyon (SPEC)

**Sürüm:** v1.0  
**Tarih:** 2026-12-24  
**Durum:** Onay Bekliyor

---

## 1. Kesinleşen Teknoloji Yığını
| Katman | Karar | Notlar |
|---|---|---|
| Çekirdek | Next.js (App Router, TypeScript) | Standart tek repo (5A, monorepo yok) |
| Veritabanı | PostgreSQL | Yerel Docker Postgres; Hetzner Docker Postgres'e `DATABASE_URL` ile taşınır |
| ORM & Migration | Drizzle ORM + Drizzle Kit | SQL-first, tip güvenli şema ve versiyonlu migration dosyaları |
| Kimlik Doğrulama | Better Auth | Kendi PostgreSQL DB'mizde; e-posta/kullanıcı adı + şifre, oturum yönetimi |
| UI | Tailwind CSS + shadcn/ui | Hafif, özelleştirilebilir, Next.js App Router uyumlu |
| Gelecek Mobil Hazırlığı | `src/domain/` izolasyonu | İş kuralları, tipler ve net hesabı Next.js/DOM bağımsız tutulur (ileride Expo'ya taşınabilir) |

---

## 2. Klasör Mimarisi (Standart Tek Repo — 5A)
```text
pusula/
├── docs/
│   ├── PRD.md
│   ├── SPEC.md
│   └── PLAN.md
├── drizzle/                  # Üretilen SQL migration dosyaları
├── src/
│   ├── app/                  # Next.js App Router sayfaları ve API route'ları
│   │   ├── (auth)/           # /login, /register, /invite/[token]
│   │   ├── (dashboard)/      # Öğretmen/koç, öğrenci ve veli panelleri
│   │   └── api/
│   │       ├── auth/[...all]/route.ts   # Better Auth handler
│   │       └── ...                      # Gerekli JSON API uçları (ileride Expo da kullanır)
│   ├── components/
│   │   ├── ui/               # shadcn/ui bileşenleri
│   │   └── ...               # Alan bileşenleri (takvim, ödev, deneme, özet)
│   ├── db/
│   │   ├── index.ts          # PostgreSQL havuzu (pg) + Drizzle istemcisi
│   │   └── schema/           # Modüler Drizzle tablo tanımları
│   ├── domain/               # SAF TYPESCRIPT — React/Next/DB bağımlılığı YOK
│   │   ├── exams/            # LGS, TYT, AYT ders tanımları ve net hesaplama motoru
│   │   ├── rbac/             # Rol sabitleri ve yetki kontrol kuralları
│   │   ├── summary/          # Haftalık veli özeti + WhatsApp metin/link üretici
│   │   └── validation/       # Ortak girdi doğrulama kuralları
│   └── server/               # Sunucu tarafı servisler, tenant guard ve auth yardımcıları
│       ├── auth.ts           # Better Auth yapılandırması
│       ├── session.ts        # getAuthContext() — userId, tenantId, role zorunlu çözümleme
│       └── services/         # Tenant-scoped iş servisleri
├── drizzle.config.ts
├── .env.example
└── package.json
```

> **Expo Hazırlık Kuralı:** `src/domain/` altındaki hiçbir dosya `next/*`, `react`, `drizzle-orm` veya `node:*` import edemez. İleride Expo eklendiğinde bu klasör doğrudan paylaşılabilir pakete dönüştürülebilir.

---

## 3. Veritabanı Şeması (PostgreSQL + Drizzle)

### 3.1. Temel Kurallar
- Tüm anahtarlar `uuid` (`defaultRandom()`).
- Better Auth çekirdek tabloları (`users`, `sessions`, `accounts`, `verifications`) Drizzle şemasında tanımlanır ve tek PostgreSQL veritabanında yaşar.
- Tüm iş (domain) tablolarında `tenant_id uuid NOT NULL REFERENCES tenants(id)` zorunludur ve `(tenant_id, ...)` bileşik indeksleriyle sorgulanır.
- Zaman damgaları `timestamp with time zone` (`timestamptz`) olarak UTC saklanır; arayüzde `Europe/Istanbul` saat diliminde gösterilir.

### 3.2. Tablolar

#### A. Kiracı (Tenant) ve Üyelik
1. **`tenants`**
   - `id` (uuid, PK)
   - `name` (text, not null — öğretmen/koç adı veya çalışma alanı adı)
   - `owner_user_id` (text/uuid, FK → `users.id`, not null)
   - `created_at`, `updated_at`

2. **`tenant_memberships`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `user_id` (text/uuid, FK → `users.id`, not null)
   - `role` (enum: `'coach' | 'tutor' | 'student' | 'parent'`, not null)
   - `status` (enum: `'active' | 'disabled'`, default `'active'`)
   - `created_at`
   - Unique index: `(tenant_id, user_id)`

#### B. Öğrenci, Veli ve Tek Kullanımlık Davet
3. **`students`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `user_id` (text/uuid, FK → `users.id`, nullable — öğrenci daveti kabul edince dolar)
   - `full_name` (text, not null)
   - `exam_track` (enum: `'LGS' | 'YKS_SAY' | 'YKS_EA' | 'YKS_SOZ' | 'YKS_DIL'`, not null)
   - `grade_level` (smallint, nullable — örn. 8, 11, 12, mezun için 13)
   - `parent_name` (text, nullable — davet öncesi/WhatsApp için ön bilgi)
   - `parent_phone` (text, nullable — E.164 normalize örn. `905XXXXXXXXX`)
   - `is_archived` (boolean, default `false`)
   - `created_at`, `updated_at`
   - Index: `(tenant_id, is_archived)`

4. **`parent_students`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `parent_user_id` (text/uuid, FK → `users.id`, not null)
   - `student_id` (uuid, FK → `students.id`, not null)
   - `relation_label` (text, nullable — örn. Anne, Baba)
   - `created_at`
   - Unique index: `(tenant_id, parent_user_id, student_id)`

5. **`invites`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `student_id` (uuid, FK → `students.id`, not null)
   - `target_role` (enum: `'student' | 'parent'`, not null)
   - `token_hash` (text, unique, not null — ham token'ın SHA-256 özeti)
   - `code_hash` (text, unique, not null — kısa kodun örn. `PSL-8K4M` normalize SHA-256 özeti)
   - `expires_at` (timestamptz, not null — varsayılan +72 saat)
   - `used_at` (timestamptz, nullable)
   - `used_by_user_id` (text/uuid, FK → `users.id`, nullable)
   - `revoked_at` (timestamptz, nullable)
   - `created_by_user_id` (text/uuid, FK → `users.id`, not null)
   - `created_at`
   - Index: `(tenant_id, student_id, target_role)`

#### C. Takvim, Yoklama ve Ders Kaydı
6. **`lesson_sessions`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `student_id` (uuid, FK → `students.id`, not null)
   - `created_by_user_id` (text/uuid, FK → `users.id`, not null)
   - `session_type` (enum: `'lesson' | 'coaching'`, not null)
   - `subject` (text, not null — örn. Matematik, Koçluk Görüşmesi)
   - `starts_at` (timestamptz, not null)
   - `ends_at` (timestamptz, not null)
   - `attendance_status` (enum: `'planned' | 'attended' | 'absent' | 'rescheduled' | 'cancelled'`, default `'planned'`)
   - `topic` (text, nullable — işlenen konu)
   - `public_note` (text, nullable — öğrenci ve veli görebilir)
   - `private_note` (text, nullable — **yalnızca `coach`/`tutor` görebilir**)
   - `created_at`, `updated_at`
   - Index: `(tenant_id, student_id, starts_at)` ve `(tenant_id, starts_at)`

#### D. Ödev Takibi
7. **`homeworks`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `student_id` (uuid, FK → `students.id`, not null)
   - `lesson_session_id` (uuid, FK → `lesson_sessions.id`, nullable)
   - `created_by_user_id` (text/uuid, FK → `users.id`, not null)
   - `subject` (text, not null)
   - `title` (text, not null)
   - `description` (text, nullable)
   - `due_date` (date, not null)
   - `status` (enum: `'assigned' | 'submitted' | 'completed' | 'incomplete' | 'missed'`, default `'assigned'`)
   - `student_submitted_at` (timestamptz, nullable)
   - `teacher_note` (text, nullable — öğrenci/veliye görünür değerlendirme notu)
   - `created_at`, `updated_at`
   - Index: `(tenant_id, student_id, due_date)` ve `(tenant_id, status)`

#### E. YKS / LGS Deneme Netleri
8. **`mock_exams`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `student_id` (uuid, FK → `students.id`, not null)
   - `entered_by_user_id` (text/uuid, FK → `users.id`, not null)
   - `exam_type` (enum: `'LGS' | 'TYT' | 'AYT'`, not null)
   - `title` (text, not null — örn. Özdebir TYT-3)
   - `exam_date` (date, not null)
   - `total_correct` (smallint, not null)
   - `total_wrong` (smallint, not null)
   - `total_blank` (smallint, not null)
   - `total_net` (numeric(6,2), not null)
   - `note` (text, nullable)
   - `created_at`, `updated_at`
   - Index: `(tenant_id, student_id, exam_date)`

9. **`mock_exam_scores`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id`, not null)
   - `mock_exam_id` (uuid, FK → `mock_exams.id` ON DELETE CASCADE, not null)
   - `subject_code` (text, not null — sabit ders kodu, Bölüm 6'da tanımlı)
   - `max_questions` (smallint, not null)
   - `correct` (smallint, not null)
   - `wrong` (smallint, not null)
   - `blank` (smallint, not null)
   - `net` (numeric(5,2), not null)
   - Unique index: `(mock_exam_id, subject_code)`

#### F. Haftalık Veli Özeti
10. **`weekly_summaries`**
    - `id` (uuid, PK)
    - `tenant_id` (uuid, FK → `tenants.id`, not null)
    - `student_id` (uuid, FK → `students.id`, not null)
    - `created_by_user_id` (text/uuid, FK → `users.id`, not null)
    - `week_start` (date, not null — Pazartesi)
    - `week_end` (date, not null — Pazar)
    - `teacher_comment` (text, nullable)
    - `generated_text` (text, not null — veli/WhatsApp için son metin)
    - `snapshot_json` (jsonb, not null — o haftaki yoklama/ödev/deneme sayıları)
    - `created_at`, `updated_at`
    - Unique index: `(tenant_id, student_id, week_start)`

---

## 4. Kimlik Doğrulama (Better Auth) ve Davet Yaşam Döngüsü

### 4.1. Öğretmen / Koç Akışı
- Kayıt (`/register`): Ad soyad, çalışma alanı adı, rol seçimi (`coach` veya `tutor`), e-posta ve şifre (min 8 karakter).
- İşlem atomiktir: Better Auth kullanıcısı oluşturulur → `tenants` kaydı açılır → `tenant_memberships` kaydı yazılır → oturum açılır.
- Giriş (`/login`): E-posta + şifre.

### 4.2. Tek Kullanımlık Davet Kodu / Linki Akışı (Kural 2A)
1. **Üretim:** Öğretmen/koç öğrenci detayından "Öğrenci Daveti" veya "Veli Daveti" üretir.
   - Sunucu kriptografik rastgele 32 byte `rawToken` (link için `/invite/<rawToken>`) ve 8 karakterli okunabilir `rawCode` (örn. `PSL-4X9K`) üretir.
   - Veritabanına yalnızca `SHA-256(rawToken)` ve `SHA-256(normalize(rawCode))` kaydedilir; düz metin bir daha DB'den okunamaz, yalnızca üretim anında öğretmene kopyalaması için tek sefer gösterilir.
   - Aynı `(student_id, target_role)` için varsa önceki kullanılmamış davetler otomatik iptal (`revoked_at = NOW()`) edilir.
2. **Doğrulama:** Öğrenci/veli `/invite/<token>` linkine tıklar veya `/invite` sayfasında kısa kodu girer. Sunucu yalnızca davet geçerli mi (`used_at IS NULL AND revoked_at IS NULL AND expires_at > NOW()`) bilgisini ve öğrencinin ilk adını/rolünü döner; hassas veri sızdırmaz.
3. **Aktivasyon (Atomik Transaction):**
   - Öğrenci/veli adını doğrular, giriş için **e-posta veya kullanıcı adı** + **kendi şifresini** (min 8 karakter) belirler.
   - Tek bir PostgreSQL transaction içinde:
     - `invites` satırı koşullu güncellenir (`WHERE id = $1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at > NOW()`). 0 satır etkilenirse işlem iptal edilir (yarış durumu / çift kullanım imkansız).
     - Better Auth kullanıcı + şifre hesabı oluşturulur.
     - `tenant_memberships` kaydı (`student` veya `parent`) eklenir.
     - `target_role === 'student'` ise `students.user_id` bağlanır; `target_role === 'parent'` ise `parent_students` kaydı açılır.
   - Oturum başlatılır; kullanıcı sonraki tüm girişlerini `/login` üzerinden kendi belirlediği bilgi + şifreyle yapar.

---

## 5. Çoklu Kiracı İzolasyonu ve RBAC Yetki Matrisi

### 5.1. İzolasyon Kuralı (Zero-Trust Tenant Guard)
- İstemciden gelen `tenantId` **asla kabul edilmez**.
- Her korunan sayfa, Server Action ve API route en başta `requireAuthContext(allowedRoles)` çağırır.
- `requireAuthContext` Better Auth oturumundan `userId`'yi doğrular, `tenant_memberships` tablosundan aktif `(tenantId, role)` bilgisini çözer ve tüm servis sorgularına bu `tenantId`'yi enjekte eder.

### 5.2. RBAC Matrisi
| Kaynak / İşlem | `coach` / `tutor` (Tenant Sahibi) | `student` | `parent` |
|---|---|---|---|
| Öğrenci & Veli profili oluşturma/düzenleme | Evet (kendi tenant'ı) | Hayır | Hayır |
| Tek kullanımlık davet üretme/iptal | Evet (kendi tenant'ı) | Hayır | Hayır |
| Takvim & Yoklama oluşturma/güncelleme | Evet (kendi tenant'ı) | Hayır | Hayır |
| Takvim & Yoklama görüntüleme | Evet (kendi tenant'ı) | Yalnızca kendi kayıtları | Yalnızca bağlı öğrenci(ler) |
| Ders kaydı (`public_note`, `topic`) okuma | Evet | Yalnızca kendi kayıtları | Yalnızca bağlı öğrenci(ler) |
| Özel öğretmen notu (`private_note`) okuma/yazma | Evet | **KESİNLİKLE HAYIR** | **KESİNLİKLE HAYIR** |
| Ödev atama ve değerlendirme (`completed`/`incomplete`/`missed`) | Evet | Hayır | Hayır |
| Ödev görüntüleme | Evet | Yalnızca kendi ödevleri | Yalnızca bağlı öğrenci(ler) |
| Ödevi "Tamamladım" (`submitted`) işaretleme | Evet | Evet (yalnızca `assigned` ödevler) | Hayır |
| YKS/LGS deneme kaydı ekleme | Evet | Evet (yalnızca kendisi için) | Hayır |
| YKS/LGS deneme netleri görüntüleme | Evet | Yalnızca kendi denemeleri | Yalnızca bağlı öğrenci(ler) |
| Haftalık veli özeti oluşturma & WhatsApp metni | Evet | Hayır | Hayır |
| Kaydedilmiş haftalık veli özetini görüntüleme | Evet | Hayır | Yalnızca bağlı öğrenci(ler) |

> **DTO Kuralı:** `student` ve `parent` rollerine dönen ders kaydı sorgularında `private_note` sütunu SQL `SELECT` seviyesinde dahi seçilmez.

---

## 6. YKS / LGS Deneme Net Hesaplama Kuralları (`src/domain/exams/`)

### 6.1. Formüller ve Doğrulama
- Her ders için: `correct >= 0`, `wrong >= 0`, `correct + wrong <= maxQuestions`, `blank = maxQuestions - correct - wrong`.
- **LGS:** `net = round2(correct - wrong / 3)` (ceza katsayısı: `1/3`)
- **TYT / AYT:** `net = round2(correct - wrong / 4)` (ceza katsayısı: `1/4`)
- Yuvarlama: Standart 2 ondalık basamak (`Math.round(val * 100) / 100`).

### 6.2. Sabit Ders Şablonları
- **LGS (Toplam 90 soru):**
  - `LGS_TUR` Türkçe (20), `LGS_INK` T.C. İnkılap Tarihi (10), `LGS_DIN` Din Kültürü (10), `LGS_ING` Yabancı Dil (10), `LGS_MAT` Matematik (20), `LGS_FEN` Fen Bilimleri (20)
- **TYT (Toplam 120 soru):**
  - `TYT_TUR` Türkçe (40), `TYT_SOS` Sosyal Bilimler (20), `TYT_MAT` Temel Matematik (40), `TYT_FEN` Fen Bilimleri (20)
- **AYT (Alan bazlı ilgili dersler girilir):**
  - `AYT_MAT` Matematik (40)
  - `AYT_FIZ` Fizik (14), `AYT_KIM` Kimya (13), `AYT_BIY` Biyoloji (13)
  - `AYT_EDE` Türk Dili ve Edebiyatı (24), `AYT_TAR1` Tarih-1 (10), `AYT_COG1` Coğrafya-1 (6)
  - `AYT_TAR2` Tarih-2 (11), `AYT_COG2` Coğrafya-2 (11), `AYT_FEL` Felsefe Grubu (12), `AYT_DIN` Din Kültürü (6)

---

## 7. Haftalık Veli Özeti ve WhatsApp Metni (`src/domain/summary/`)
- Seçilen öğrenci + `[weekStart, weekEnd]` aralığındaki veriler toplanır.
- Üretilen Türkçe metin şablonu sade, okunaklı ve WhatsApp biçimlendirmesine (`*kalın*`) uygundur:
  - Başlık: öğrenci adı + hafta tarih aralığı
  - Ders & Yoklama özeti (katıldığı / katılmadığı dersler + işlenen konular)
  - Ödev durumu (tamamlanan / eksik / yapılmayan / bekleyen ödevler)
  - Deneme netleri (o hafta girilen sınav adı + toplam net + ders özetleri)
  - Koç/Öğretmen haftalık değerlendirme notu (varsa)
- **Tek Tıkla Aksiyonlar:**
  1. `navigator.clipboard.writeText(generatedText)` ile panoya kopyalama.
  2. `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(generatedText)}` (telefon yoksa `https://wa.me/?text=...`) linki ile yeni sekmede WhatsApp açma.

---

## 8. Ortam Değişkenleri ve Docker PostgreSQL (Yerel → Hetzner)
Uygulama hiçbir yerel sunucu bilgisine gömülü bağımlılık taşımaz; tüm bağlantı ayarları `.env` üzerinden okunur:

```env
DATABASE_URL="postgresql://<user>:<password>@<host>:<port>/pusula"
BETTER_AUTH_SECRET="<32+ char random secret>"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

- **Yerel geliştirme:** Mevcut yerel Docker PostgreSQL üzerinde `pusula` veritabanı kullanılır.
- **Hetzner geçişi:** Aynı `DATABASE_URL` formatıyla Hetzner'daki Docker PostgreSQL'e bağlanılır; `drizzle-kit migrate` ile şema otomatik uygulanır.
