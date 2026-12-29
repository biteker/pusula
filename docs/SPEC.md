# Pusula — Teknik Spesifikasyon (SPEC)

**Sürüm:** v1.1  
**Tarih:** 2026-12-28  
**Durum:** Onaylandı / Uygulamaya Hazır

---

## 1. Kesinleşen Teknoloji Yığını

| Katman | Karar | Notlar |
|---|---|---|
| Çekirdek | Next.js (App Router, TypeScript, Strict Mode) | Standart tek repo; Mobil-öncelikli PWA (`manifest.webmanifest` + Service Worker) |
| Veritabanı | PostgreSQL 16+ | Bileşik FK + Row-Level Security (RLS) + `timestamptz` (UTC) |
| ORM & Migration | Drizzle ORM + Drizzle Kit | Versiyonlu SQL migration'lar + RLS/constraint custom SQL desteği |
| Kimlik Doğrulama | Better Auth (`emailAndPassword` + `username` + `bearer` eklentileri) | Kendi PostgreSQL DB'mizde; web için HTTP-only cookie, gelecek Expo için Bearer token |
| UI & Mobil UX | Tailwind CSS + shadcn/ui | 360px+ mobil öncelikli tasarım, alt navigasyon çubuğu, klavye-dostu hızlı veri tabloları |
| Bildirim & E-posta | Web Push (`web-push` VAPID) + SMTP/Resend E-posta | Şifre sıfırlama, ödev/plan hatırlatma, haftalık özet ve devamsızlık bildirimi |
| Hata İzleme & Log | Sentry + Yapılandırılmış JSON Log (Pino) | Hassas veri (PII / `private_note` / token) maskelemeli |
| Gelecek Mobil Hazırlığı | `src/domain/` + `/api/v1/` JSON katmanı | İş kuralları `src/domain/` ve `src/server/services/` içinde; Server Action'lar yalnızca ince web sarmalayıcısı |

---

## 2. Klasör Mimarisi ve Katman Sınırları

```text
pusula/
├── docs/
│   ├── PRD.md
│   ├── SPEC.md
│   └── PLAN.md
├── drizzle/                      # Versiyonlu SQL migration dosyaları (RLS dahil)
├── public/
│   ├── manifest.webmanifest      # PWA tanımı
│   └── sw.js                     # Web Push & temel PWA service worker
├── src/
│   ├── app/
│   │   ├── (auth)/               # /login, /register, /forgot-password, /reset-password, /invite, /invite/[token]
│   │   ├── (onboarding)/         # /onboarding (yarım kalan kayıt tamamlama + 3 adımlı ilk kurulum)
│   │   ├── (dashboard)/          # Aktif üyeliğe (educator | student | parent) göre mobil-uyumlu paneller
│   │   └── api/
│   │       ├── auth/[...all]/    # Better Auth handler
│   │       ├── health/           # Liveness & DB bağlantı kontrolü
│   │       └── v1/               # İstemci-bağımsız JSON API uçları (Web fetch + gelecek Expo istemcisi)
│   ├── components/
│   │   ├── ui/                   # shadcn/ui temel bileşenler
│   │   └── ...                   # Takvim, toplu yoklama, çalışma planı, deneme matrisi, özet kuyruğu
│   ├── db/
│   │   ├── index.ts              # pg Pool + Drizzle istemcisi + withTenantContext() RLS yardımcısı
│   │   └── schema/               # Modüler Drizzle şemaları + bileşik FK tanımları
│   ├── domain/                   # SAF TYPESCRIPT — next/*, react, drizzle-orm, node:* YASAK
│   │   ├── exams/                # LGS, TYT (hızlı + alt branş), AYT, YDT şablonları ve net motoru
│   │   ├── coaching/             # Haftalık çalışma/soru hedefi uyum hesapları ve konu yüzdesi
│   │   ├── rbac/                 # Rol ve mod yetki kuralları
│   │   ├── summary/              # Haftalık veli özeti + karakter bütçeli WhatsApp metin/link üretici
│   │   └── phone/                # E.164 telefon normalizasyonu ve doğrulama
│   └── server/
│       ├── auth.ts               # Better Auth + eklentiler + databaseHooks
│       ├── session.ts            # requireAuthContext() + aktif üyelik (workspace switcher) çözümleme
│       ├── crypto.ts             # AES-256-GCM (private_note) ve HMAC-SHA256 (invite token/code)
│       ├── rate-limit.ts         # PostgreSQL / bellek tabanlı kayan pencere hız sınırlayıcı
│       ├── notifications/        # E-posta ve Web Push gönderim servisleri
│       └── services/             # Tüm iş mantığı burada yaşar (Server Action ve /api/v1 ortak çağırır)
├── scripts/
│   └── backup-db.sh              # Şifreli pg_dump yedekleme betiği
├── docker-compose.prod.yml
├── drizzle.config.ts
├── .env.example
└── package.json
```

> **Mimari Kural (Expo Uyumluluğu):**
> 1. `src/domain/` altında hiçbir framework veya Node.js modülü import edilemez (ESLint `no-restricted-imports` kuralı ile CI'da zorlanır).
> 2. Hiçbir iş kuralı doğrudan Next.js Server Action içine yazılmaz. Server Action'lar ve `/api/v1/*` route handler'ları yalnızca girdi doğrulayıp `src/server/services/*` fonksiyonlarını çağırır. Expo mobil uygulaması yazıldığında Server Action yerine doğrudan `/api/v1/*` + Better Auth `Bearer` token kullanacaktır.

---

## 3. Veritabanı Şeması, Bileşik Anahtarlar ve RLS (PostgreSQL + Drizzle)

### 3.1. Temel Bütünlük ve İzolasyon Kuralları
1. Tüm birincil anahtarlar `uuid` (`defaultRandom()`).
2. Tüm zaman damgaları `timestamptz` (UTC) olarak saklanır. Hafta ve gün sınırları hesaplanırken her zaman `Europe/Istanbul` saat dilimi esas alınır ve sorguya UTC aralığı olarak çevrilir.
3. **Bileşik Yabancı Anahtar (Composite FK) Zorunluluğu:** `tenants` altındaki her ana tabloda `UNIQUE (tenant_id, id)` kısıtı bulunur. Alt tablolar yalnızca `student_id` ile değil, **`FOREIGN KEY (tenant_id, student_id) REFERENCES students(tenant_id, id)`** şeklinde bağlanır. Böylece uygulama kodunda hata yapılsa bile bir tenant'ın kaydını başka bir tenant'ın öğrencisine/dersine bağlamak veritabanı seviyesinde imkansızdır.
4. **PostgreSQL Row-Level Security (RLS):** Tüm `tenant_id` içeren tablolarda RLS aktiftir (`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`). Servis katmanı her isteği `SET LOCAL app.current_tenant_id = '<uuid>'` ayarlayan `withTenantTransaction(tenantId, tx => ...)` içinde çalıştırır.

### 3.2. Tablolar

#### A. Kimlik, Kiracı (Tenant), Üyelik ve Güvenlik
1. **Better Auth Çekirdek Tabloları (`users`, `sessions`, `accounts`, `verifications`)**
   - `users` ek alanları: `username` (text, unique, nullable — Better Auth username eklentisi), `display_username` (text, nullable), `has_real_email` (boolean, default `true` — e-postasız öğrenciler için `<uuid>@noemail.pusula.local` atandığında `false` olur ve bu adreslere asla e-posta gönderilmez).
   - `sessions` ek alanı: `active_membership_id` (uuid, nullable, FK → `tenant_memberships.id` ON DELETE SET NULL — kullanıcının seçili çalışma alanı ve rolü).

2. **`tenants`**
   - `id` (uuid, PK)
   - `name` (text, not null)
   - `owner_user_id` (uuid, FK → `users.id`, not null)
   - `is_tutor_enabled` (boolean, not null, default `true` — özel ders modu)
   - `is_coach_enabled` (boolean, not null, default `true` — eğitim koçluğu modu)
   - `plan_code` (enum: `'free' | 'pro'`, not null, default `'free'`)
   - `max_active_students` (smallint, not null, default `3` — erken erişim/testte yapılandırılabilir)
   - `created_at`, `updated_at`

3. **`tenant_memberships`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
   - `user_id` (uuid, FK → `users.id` ON DELETE CASCADE, not null)
   - `role` (enum: `'educator' | 'student' | 'parent'`, not null)
   - `status` (enum: `'active' | 'disabled'`, not null, default `'active'`)
   - `created_at`, `updated_at`
   - Unique index: `(tenant_id, user_id, role)` — aynı kullanıcı farklı tenant'larda veya gerekirse farklı rollerde yer alabilir.

#### B. Öğrenci, Veli, Davet, Şifre Sıfırlama ve KVKK Onayları
4. **`students`**
   - `id` (uuid, PK), Unique: `(tenant_id, id)`
   - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
   - `user_id` (uuid, FK → `users.id` ON DELETE SET NULL, nullable)
   - `full_name` (text, not null)
   - `exam_track` (enum: `'LGS' | 'YKS_SAY' | 'YKS_EA' | 'YKS_SOZ' | 'YKS_DIL'`, not null)
   - `grade_level` (smallint, nullable — 5..12, mezun için 13)
   - `is_minor` (boolean, not null, default `true` — 18 yaş altı KVKK akışı için)
   - `educator_parent_notice_confirmed_at` (timestamptz, nullable — eğitmenin veliyi bilgilendirdiği beyanı)
   - `parent_name` (text, nullable)
   - `parent_phone_e164` (text, nullable — örn. `905321234567`)
   - `is_demo` (boolean, not null, default `false` — onboarding örnek öğrencisi; kotadan düşmez)
   - `is_archived` (boolean, not null, default `false`)
   - `archived_at` (timestamptz, nullable)
   - `created_at`, `updated_at`
   - Index: `(tenant_id, is_archived, is_demo)` ve Unique partial: `(tenant_id, user_id) WHERE user_id IS NOT NULL`

5. **`parent_students`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, not null)
   - `parent_user_id` (uuid, FK → `users.id` ON DELETE CASCADE, not null)
   - `student_id` (uuid, not null)
   - `relation_label` (text, nullable — Anne, Baba, Vasi)
   - `revoked_at` (timestamptz, nullable — veli erişimini kaldırma durumu, örn. velayet değişimi)
   - `created_at`
   - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
   - Unique index: `(tenant_id, parent_user_id, student_id)`

6. **`invites`**
   - `id` (uuid, PK)
   - `tenant_id` (uuid, not null)
   - `student_id` (uuid, not null)
   - `target_role` (enum: `'student' | 'parent'`, not null)
   - `token_hmac` (text, unique, not null — `HMAC-SHA256(INVITE_PEPPER_SECRET, rawToken)`)
   - `code_hmac` (text, unique, not null — `HMAC-SHA256(INVITE_PEPPER_SECRET, normalize(rawCode))`)
   - `expires_at` (timestamptz, not null — varsayılan +72 saat)
   - `used_at` (timestamptz, nullable)
   - `used_by_user_id` (uuid, FK → `users.id` ON DELETE SET NULL, nullable)
   - `revoked_at` (timestamptz, nullable)
   - `created_by_user_id` (uuid, FK → `users.id`, not null)
   - `created_at`
   - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`

7. **`local_password_resets`** *(E-postası olmayan öğrenci/veli hesapları için eğitmen destekli sıfırlama)*
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
   - `target_user_id` (uuid, FK → `users.id` ON DELETE CASCADE, not null)
   - `code_hmac` (text, unique, not null — tek kullanımlık 8 karakterli sıfırlama kodunun HMAC özeti)
   - `expires_at` (timestamptz, not null — +30 dakika)
   - `used_at` (timestamptz, nullable)
   - `created_by_user_id` (uuid, FK → `users.id`, not null)
   - `created_at`

8. **`consent_logs`** *(KVKK Aydınlatma, DPA ve Veli Açık Rıza Kayıtları)*
   - `id` (uuid, PK)
   - `tenant_id` (uuid, FK → `tenants.id` ON DELETE SET NULL, nullable)
   - `user_id` (uuid, FK → `users.id` ON DELETE SET NULL, nullable)
   - `student_id` (uuid, nullable)
   - `consent_type` (enum: `'educator_terms_dpa' | 'parent_minor_consent' | 'kvkk_notice'`, not null)
   - `document_version` (text, not null — örn. `'2026.1'`)
   - `ip_hash` (text, nullable — ham IP yerine günlük tuzlu hash)
   - `user_agent` (text, nullable)
   - `consented_at` (timestamptz, not null)

#### C. Takvim, Tekrarlayan Seriler, Grup Katılımcıları ve Ders Kaydı
9. **`lesson_series`** *(Haftalık tekrarlayan ders/koçluk serisi)*
   - `id` (uuid, PK), Unique: `(tenant_id, id)`
   - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
   - `session_type` (enum: `'lesson' | 'coaching'`, not null)
   - `subject` (text, not null)
   - `day_of_week` (smallint, not null — 1=Pazartesi .. 7=Pazar)
   - `start_time_local` (time, not null — `Europe/Istanbul`)
   - `duration_minutes` (smallint, not null)
   - `starts_on` (date, not null)
   - `ends_on` (date, not null)
   - `is_active` (boolean, default `true`)
   - `created_at`

10. **`lesson_sessions`**
    - `id` (uuid, PK), Unique: `(tenant_id, id)`
    - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
    - `series_id` (uuid, nullable) — Composite FK → `lesson_series(tenant_id, id) ON DELETE SET NULL`
    - `rescheduled_from_session_id` (uuid, nullable) — Composite FK → `lesson_sessions(tenant_id, id) ON DELETE SET NULL`
    - `created_by_user_id` (uuid, FK → `users.id`, not null)
    - `session_type` (enum: `'lesson' | 'coaching'`, not null)
    - `subject` (text, not null)
    - `starts_at` (timestamptz, not null)
    - `ends_at` (timestamptz, not null)
    - `session_status` (enum: `'planned' | 'completed' | 'rescheduled' | 'cancelled'`, not null, default `'planned'`)
    - `curriculum_topic_id` (uuid, FK → `curriculum_topics.id`, nullable)
    - `topic` (text, nullable)
    - `public_note` (text, nullable — veli ve öğrenciye açık)
    - `private_note_encrypted` (text, nullable — **AES-256-GCM şifreli, yalnızca `educator` okuyabilir**)
    - `created_at`, `updated_at`
    - Check constraint: `ends_at > starts_at`
    - Index: `(tenant_id, starts_at)`

11. **`lesson_session_attendees`** *(Birebir ve 1–6 kişilik küçük grup desteği)*
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `lesson_session_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `attendance_status` (enum: `'planned' | 'attended' | 'absent' | 'excused' | 'cancelled'`, not null, default `'planned'`)
    - `student_private_note_encrypted` (text, nullable — **AES-256-GCM şifreli, yalnızca `educator`**)
    - `updated_at`
    - Composite FK 1: `(tenant_id, lesson_session_id) → lesson_sessions(tenant_id, id) ON DELETE CASCADE`
    - Composite FK 2: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Unique index: `(lesson_session_id, student_id)` ve Index: `(tenant_id, student_id)`

#### D. Müfredat Konu Takibi, Ödevler ve Koçluk Çalışma/Soru Takibi
12. **`curriculum_topics`** *(Sistem genelinde sabit/tohumlanan LGS & YKS konu ağacı — `tenant_id` içermez, salt okunur referans)*
    - `id` (uuid, PK)
    - `exam_group` (enum: `'LGS' | 'TYT' | 'AYT' | 'YDT'`, not null)
    - `subject_code` (text, not null)
    - `title` (text, not null)
    - `sort_order` (smallint, not null)
    - Unique index: `(exam_group, subject_code, title)`

13. **`student_topic_progress`**
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `curriculum_topic_id` (uuid, FK → `curriculum_topics.id` ON DELETE CASCADE, not null)
    - `status` (enum: `'not_started' | 'in_progress' | 'completed' | 'needs_review'`, not null, default `'not_started'`)
    - `updated_at`
    - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Unique index: `(tenant_id, student_id, curriculum_topic_id)`

14. **`homeworks`**
    - `id` (uuid, PK), Unique: `(tenant_id, id)`
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `lesson_session_id` (uuid, nullable)
    - `batch_group_id` (uuid, nullable — toplu ödev atandığında kardeş kayıtları gruplamak için)
    - `created_by_user_id` (uuid, FK → `users.id`, not null)
    - `subject` (text, not null)
    - `title` (text, not null)
    - `description` (text, nullable)
    - `due_date` (date, not null)
    - `status` (enum: `'assigned' | 'submitted' | 'completed' | 'incomplete' | 'missed'`, not null, default `'assigned'`)
    - `student_submitted_at` (timestamptz, nullable)
    - `evaluated_at` (timestamptz, nullable)
    - `teacher_note` (text, nullable — görünür değerlendirme notu)
    - `created_at`, `updated_at`
    - Composite FK 1: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Composite FK 2: `(tenant_id, lesson_session_id) → lesson_sessions(tenant_id, id) ON DELETE SET NULL`
    - Index: `(tenant_id, student_id, due_date)` ve `(tenant_id, status, due_date)`

15. **`study_tasks`** *(Koçluk haftalık çalışma ve soru hedefi kalemleri)*
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `week_start` (date, not null — Pazartesi)
    - `day_of_week` (smallint, nullable — 1..7; boşsa tüm haftaya yayılı hedef)
    - `subject` (text, not null)
    - `title` (text, not null — örn. "Paragraf 3 Test + Problem Tekrarı")
    - `target_questions` (smallint, not null, default `0`)
    - `is_completed` (boolean, not null, default `false`)
    - `completed_at` (timestamptz, nullable)
    - `created_at`, `updated_at`
    - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Index: `(tenant_id, student_id, week_start)`

16. **`daily_question_logs`** *(Öğrenci veya koçun girdiği günlük soru çözüm sayıları)*
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `entered_by_user_id` (uuid, FK → `users.id`, not null)
    - `log_date` (date, not null)
    - `subject` (text, not null)
    - `solved_count` (smallint, not null — `> 0 AND <= 2000`)
    - `correct_count` (smallint, nullable)
    - `wrong_count` (smallint, nullable)
    - `created_at`, `updated_at`
    - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Unique index: `(tenant_id, student_id, log_date, subject)` (aynı gün/ders için kolay upsert)

#### E. YKS / LGS / YDT Deneme Netleri
17. **`mock_exams`**
    - `id` (uuid, PK), Unique: `(tenant_id, id)`
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `entered_by_user_id` (uuid, FK → `users.id`, not null)
    - `entered_by_role` (enum: `'educator' | 'student'`, not null)
    - `is_verified_by_educator` (boolean, not null, default `true` — öğrenci girdiyse `false` başlar, eğitmen onaylayabilir)
    - `exam_type` (enum: `'LGS' | 'TYT' | 'AYT' | 'YDT'`, not null)
    - `template_version` (text, not null, default `'2026-v1'`)
    - `breakdown_mode` (enum: `'standard' | 'detailed'`, not null, default `'standard'`)
    - `title` (text, not null)
    - `exam_date` (date, not null)
    - `total_correct` (smallint, not null)
    - `total_wrong` (smallint, not null)
    - `total_blank` (smallint, not null)
    - `total_net` (numeric(6,2), not null)
    - `note` (text, nullable)
    - `created_at`, `updated_at`
    - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Index: `(tenant_id, student_id, exam_date)`

18. **`mock_exam_scores`**
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `mock_exam_id` (uuid, not null)
    - `subject_code` (text, not null)
    - `max_questions` (smallint, not null)
    - `correct` (smallint, not null)
    - `wrong` (smallint, not null)
    - `blank` (smallint, not null)
    - `net` (numeric(5,2), not null)
    - Composite FK: `(tenant_id, mock_exam_id) → mock_exams(tenant_id, id) ON DELETE CASCADE`
    - Unique index: `(mock_exam_id, subject_code)`

#### F. Haftalık Veli Özeti, Bildirim Abonelikleri ve Denetim Kaydı
19. **`weekly_summaries`**
    - `id` (uuid, PK)
    - `tenant_id` (uuid, not null)
    - `student_id` (uuid, not null)
    - `created_by_user_id` (uuid, FK → `users.id`, not null)
    - `week_start` (date, not null — Pazartesi)
    - `week_end` (date, not null — Pazar)
    - `status` (enum: `'draft' | 'published'`, not null, default `'draft'`)
    - `published_at` (timestamptz, nullable)
    - `whatsapp_opened_at` (timestamptz, nullable — toplu kuyrukta "gönderildi/açıldı" takibi için)
    - `teacher_comment` (text, nullable)
    - `generated_text` (text, not null — eğitmenin son düzenlemesini de destekleyen nihai metin)
    - `snapshot_json` (jsonb, not null)
    - `created_at`, `updated_at`
    - Composite FK: `(tenant_id, student_id) → students(tenant_id, id) ON DELETE CASCADE`
    - Unique index: `(tenant_id, student_id, week_start)`

20. **`push_subscriptions`** *(PWA Web Push abonelikleri)*
    - `id` (uuid, PK)
    - `user_id` (uuid, FK → `users.id` ON DELETE CASCADE, not null)
    - `endpoint` (text, unique, not null)
    - `p256dh` (text, not null)
    - `auth` (text, not null)
    - `created_at`

21. **`audit_logs`** *(Anlaşmazlık ve güvenlik denetim izi)*
    - `id` (uuid, PK)
    - `tenant_id` (uuid, FK → `tenants.id` ON DELETE CASCADE, not null)
    - `actor_user_id` (uuid, FK → `users.id` ON DELETE SET NULL, nullable)
    - `action` (text, not null — örn. `'attendance.updated'`, `'invite.accepted'`, `'student.deleted'`, `'password_reset.issued'`)
    - `entity_type` (text, not null)
    - `entity_id` (uuid, nullable)
    - `metadata_json` (jsonb, nullable — PII içermeyen eski/yeni durum farkı)
    - `created_at` (timestamptz, not null)
    - Index: `(tenant_id, created_at DESC)`

---

## 4. Kimlik Doğrulama, Transaction Güvenliği ve Davet Yaşam Döngüsü

### 4.1. Better Auth + Drizzle Tutarlılık Stratejisi (Yarım Kalmış Kayıt Önleme)
Better Auth kullanıcı oluşturma işlemini kendi adapter sorgusuyla yaptığı için dış Drizzle transaction'ından bağımsız çalışabilir. Yarım kalmış kullanıcı (`users` satırı var ama `tenants` veya `tenant_memberships` satırı yok) oluşmasını önlemek için **iki katmanlı idempotent mimari** uygulanır:
1. **Kayıt Sonrası İdempotent Kurulum (`ensureEducatorTenant`):** `/register` akışı Better Auth kullanıcısını oluşturduktan hemen sonra tek bir PostgreSQL transaction'ı içinde `tenants`, `tenant_memberships`, `consent_logs` ve `sessions.active_membership_id` kayıtlarını yazar.
2. **Otomatik Kurtarma Kapısı (`/onboarding`):** Ağ kesintisi nedeniyle 1. adım yarım kalırsa, `requireAuthContext()` aktif üyeliği olmayan oturum açmış kullanıcıyı hata vermek yerine `/onboarding` ekranına yönlendirir ve kurulumu güvenli biçimde tamamlatır.

### 4.2. Çoklu Çalışma Alanı Seçimi (Workspace Switcher)
- `requireAuthContext()` önce `session.active_membership_id`'ye bakar ve bu üyeliğin aynı `user_id`'ye ait ve `status = 'active'` olduğunu doğrular.
- Boşsa veya geçersizse kullanıcının en son aktif `tenant_memberships` kaydını otomatik seçer ve oturuma yazar.
- Kullanıcının birden fazla aktif üyeliği varsa (örn. 2 öğretmeni olan öğrenci veya hem eğitmen hem başka yerde veli olan kullanıcı) üst barda **Çalışma Alanı Değiştirici** görünür (`POST /api/v1/auth/switch-membership`).
- Öğrenci arşivlendiğinde (`students.is_archived = true`), öğrenci ve bağlı velisi geçmiş verilerini **salt okunur** görmeye devam eder ancak yeni ödev teslimi veya soru/deneme girişi yapamaz; eğitmen isterse üyeliği `disabled` yaparak erişimi tamamen kapatabilir.

### 4.3. Yüksek Güvenlikli Tek Kullanımlık Davet Akışı
1. **Üretim:**
   - `rawToken`: 32 byte kriptografik rastgele değer (`base64url` → `/invite/<rawToken>`).
   - `rawCode`: Karışan karakterler (`0, O, 1, I, L`) çıkarılmış 32 karakterlik alfabeden **8 kriptografik rastgele karakter** (`PSL-XXXX-XXXX` → `32^8 ≈ 1.1 trilyon` kombinasyon).
   - Veritabanına yalnızca `HMAC-SHA256(INVITE_PEPPER_SECRET, ...)` özetleri yazılır. Aynı `(student_id, target_role)` için önceki kullanılmamış davetler iptal edilir.
2. **Önizleme (`GET /invite/[token]` veya `POST /api/v1/invites/preview`):**
   - **WhatsApp / Telegram Link Önizleme Bot Koruması:** `GET` isteği veritabanında **hiçbir yazma işlemi yapmaz**, daveti kesinlikle tüketmez.
   - **PII Sızıntısı Koruması:** Doğrulama yanıtı öğrencinin tam adını **dönmez**; yalnızca `{ valid: true, workspaceName: "Ayşe Hoca Matematik", targetRole: "parent", maskedStudentHint: "E*** K***", requiresMinorConsent: true }` döner.
3. **Kabul Etme (`POST /api/v1/invites/accept`) — İki Yol:**
   - **Yol A (Mevcut Hesapla Kabul):** Kullanıcı zaten oturum açmışsa (veya giriş yaparsa) yeni `users` kaydı açılmaz; mevcut `user_id` kullanılır (2 öğretmeni olan öğrenci ve 2 çocuğu olan veli senaryosu).
   - **Yol B (Yeni Hesapla Kabul):** Kullanıcı e-posta **veya** benzersiz kullanıcı adı + şifre (min 8 karakter) belirler. Yalnızca kullanıcı adı seçildiyse Better Auth için `<uuid>@noemail.pusula.local` (`has_real_email = false`) atanır.
   - **Atomik Tüketim:** `UPDATE invites SET used_at = NOW(), used_by_user_id = $userId WHERE id = $id AND used_at IS NULL AND revoked_at IS NULL AND expires_at > NOW() RETURNING id` sorgusu 0 satır dönerse işlem derhal geri alınır (yarış durumu imkansız). Aynı transaction'da `tenant_memberships`, `students.user_id` / `parent_students`, `consent_logs` ve `audit_logs` yazılır.

### 4.4. Hız Sınırlama (Rate Limiting) ve Şifre Sıfırlama
- **Rate Limit Kuralları:**
  - `/api/v1/invites/preview` ve `/api/v1/invites/accept`: IP başına **10 deneme / 15 dakika**, başarısız denemelerde artan gecikme.
  - `/login` ve `/forgot-password`: IP + hesap başına **10 deneme / 15 dakika**.
- **Şifre Sıfırlama:**
  - `has_real_email = true` kullanıcılar: Better Auth e-posta sıfırlama akışı (30 dk süreli tek kullanımlık link).
  - `has_real_email = false` öğrenci/veliler: Eğitmen öğrenci detayından **"Şifre Sıfırlama Kodu Üret"** butonuna basar (`local_password_resets`, 30 dk geçerli 8 haneli kod); öğrenci `/reset-password` ekranında kullanıcı adı + bu kod ile yeni şifresini belirler ve tüm eski oturumları sonlandırılır.
- **Oturum Güvenliği:** Ortak cihazlar için "Beni bu cihazda hatırla" kapalıysa kısa oturum (24 saat), açıksa 14 gün; profil ayarlarında **"Diğer Tüm Cihazlardan Çıkış Yap"** aksiyonu bulunur.

---

## 5. RBAC Yetki Matrisi (Tam CRUD)

| Kaynak | `educator` (Tenant Sahibi) | `student` | `parent` (Aktif Bağlı) |
|---|---|---|---|
| Öğrenci oluşturma / düzenleme / arşivleme / kalıcı silme / dışa aktarma | Tam Yetki | Hayır | Kendi çocuğu için veri dışa aktarma/silme talebi |
| Davet ve yerel şifre sıfırlama kodu üretme / iptal | Tam Yetki | Hayır | Hayır |
| Veli bağlantısını kaldırma (`parent_students.revoked_at`) | Tam Yetki | Hayır | Hayır |
| Takvim (tekil/seri/grup) ve yoklama CRUD | Tam Yetki | Salt Okunur (yalnızca kendi katıldığı seanslar) | Salt Okunur (bağlı öğrencinin seansları) |
| Ders kaydı (`topic`, `public_note`) | Okuma / Yazma | Salt Okunur (kendi seansları) | Salt Okunur (bağlı öğrenci) |
| Özel eğitmen notu (`private_note_encrypted`) | Okuma / Yazma (çözülmüş) | **ASLA (SQL SELECT dışı)** | **ASLA (SQL SELECT dışı)** |
| Müfredat konu durumu (`student_topic_progress`) | Okuma / Yazma | Salt Okunur | Salt Okunur |
| Ödev (`homeworks`) oluşturma / düzenleme / silme / değerlendirme | Tam Yetki | Salt Okunur + `assigned → submitted` işaretleme | Salt Okunur |
| Haftalık çalışma görevi (`study_tasks`) | Tam Yetki | Salt Okunur + görev tamamlama (`is_completed`) | Salt Okunur |
| Günlük soru kaydı (`daily_question_logs`) | Tam Yetki | Kendi kaydını ekleme / aynı hafta içinde güncelleme | Salt Okunur |
| Deneme sınavı (`mock_exams`) | Tam Yetki + öğrenci girişini doğrulama/düzenleme/silme | Kendi denemesini ekleme; eğitmenin onaylamadığı kendi girişini düzenleme/silme | Salt Okunur |
| Haftalık veli özeti (`weekly_summaries`) | Taslak oluşturma, düzenleme, yayınlama, silme | Hayır | Yalnızca `status = 'published'` özetleri okuma |

---

## 6. YKS / LGS / YDT Deneme Net Motoru (`src/domain/exams/`)

### 6.1. Formüller ve Doğrulama
- Her ders satırı için: `Number.isInteger(correct) && Number.isInteger(wrong)`, `correct >= 0`, `wrong >= 0`, `correct + wrong <= maxQuestions`, `blank = maxQuestions - correct - wrong`.
- **LGS:** `net = Math.round((correct - wrong / 3) * 100) / 100`
- **TYT / AYT / YDT:** `net = Math.round((correct - wrong / 4) * 100) / 100`
- Negatif net (örn. `0 D, 4 Y → -1.00`) geçerlidir ve sıfıra yuvarlanmaz.

### 6.2. Versiyonlu Sınav Şablonları (`template_version = '2026-v1'`)
- **LGS (90 Soru):** `LGS_TUR` (20), `LGS_INK` (10), `LGS_DIN` (10), `LGS_ING` (10), `LGS_MAT` (20), `LGS_FEN` (20).
- **TYT — Standart Hızlı Mod (120 Soru):** `TYT_TUR` (40), `TYT_SOS` (20), `TYT_MAT` (40), `TYT_FEN` (20).
- **TYT — Detaylı Alt Branş Modu (120 Soru):** `TYT_TUR` (40), `TYT_TAR` (5), `TYT_COG` (5), `TYT_FEL` (5), `TYT_DIN` (5), `TYT_MAT` (40), `TYT_FIZ` (7), `TYT_KIM` (7), `TYT_BIY` (6).
- **AYT (Alan Bazlı Varsayılan Ders Eşleşmesi):**
  - `YKS_SAY`: `AYT_MAT` (40), `AYT_FIZ` (14), `AYT_KIM` (13), `AYT_BIY` (13) — Toplam 80 soru.
  - `YKS_EA`: `AYT_MAT` (40), `AYT_EDE` (24), `AYT_TAR1` (10), `AYT_COG1` (6) — Toplam 80 soru.
  - `YKS_SOZ`: `AYT_EDE` (24), `AYT_TAR1` (10), `AYT_COG1` (6), `AYT_TAR2` (11), `AYT_COG2` (11), `AYT_FEL` (12), `AYT_DIN` (6) — Toplam 80 soru.
  - Kullanıcı formda isterse alan dışı ek ders satırını da açabilir.
- **YDT (`YKS_DIL` — 80 Soru):** `YDT_DIL` Yabancı Dil Testi (80).

---

## 7. Haftalık Veli Özeti, Saat Dilimi ve WhatsApp Kuralları (`src/domain/summary/`)

### 7.1. Kesin Tarih ve Dahil Etme Kuralları
Bir hafta `weekStart` (Pazartesi) ve `weekEnd` (Pazar) olarak tanımlanır:
- **Seanslar (`lesson_sessions`):** `starts_at` değeri `Europe/Istanbul` saat diliminde `[Pazartesi 00:00:00, Pazar 23:59:59.999]` aralığına düşen seanslar.
- **Ödevler (`homeworks`):** `due_date` değeri `[weekStart, weekEnd]` içinde olan **veya** bu hafta içinde değerlendirilen (`evaluated_at` bu aralıkta olan) ödevler.
- **Çalışma & Soru Takibi (`study_tasks`, `daily_question_logs`):** `week_start = weekStart` olan çalışma görevleri ve `log_date` değeri `[weekStart, weekEnd]` içinde olan soru kayıtları.
- **Denemeler (`mock_exams`):** `exam_date` değeri `[weekStart, weekEnd]` içinde olan denemeler (geç girilen eski tarihli deneme için eğitmen özet önizlemesinde "Bu hafta girilen tüm denemeleri dahil et" kutusunu açabilir).

### 7.2. Karakter Bütçesi, Telefon Normalizasyonu ve Paylaşım Dayanıklılığı
- **Karakter Bütçesi:** URL kodlaması (`encodeURIComponent`) Türkçe karakterleri 3 byte'a çıkardığından, `wa.me` linkine konulan metin **1.400 karakteri** aşarsa özetleyici konu/ödev listesini otomatik olarak "+N diğer ödev (detaylar veli panelinde)" şeklinde kısaltır; panoya kopyalanan sürümde ise tam metin korunur.
- **Telefon Normalizasyonu (`src/domain/phone/`):**
  - Boşluk, parantez ve tireler temizlenir.
  - `05XXXXXXXXX` → `905XXXXXXXXX`; `5XXXXXXXXX` (10 hane) → `905XXXXXXXXX`; `+905XXXXXXXXX` → `905XXXXXXXXX`; `+` ile başlayan uluslararası E.164 numaralar (`8–15` rakam) olduğu gibi rakam dizisine çevrilir. Geçersiz numara kaydedilmez.
- **Pano Yedek Mekanizması:** `navigator.clipboard.writeText` başarısız olursa (örn. eski iOS webview kısıtları) seçili `<textarea>` + manuel kopyalama modalı otomatik açılır.

---

## 8. Fonksiyonel Olmayan Gereksinimler (NFR), Operasyon ve Dağıtım

### 8.1. Performans ve Kullanılabilirlik Hedefleri
- Ana panel ve günlük yoklama ekranı sunucu yanıt süresi (p95): **< 300 ms** (tek VPS, 500 aktif eğitmen / 10.000 öğrenci ölçeğinde).
- Mobil öncelikli arayüz: **360px** genişlikten itibaren tüm formlar tek elle kullanılabilir; deneme girişi masaüstünde tablo, mobilde akordeon/sayısal tuş takımı (`inputMode="numeric"`) olarak açılır.

### 8.2. Ortam Değişkenleri (`.env.example`)
```env
DATABASE_URL="postgresql://pusula:<strong_password>@localhost:5432/pusula"
BETTER_AUTH_SECRET="<min-32-byte-random-secret>"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Kriptografi (Davet HMAC ve Özel Not Şifreleme)
INVITE_PEPPER_SECRET="<min-32-byte-random-secret>"
PRIVATE_NOTE_ENCRYPTION_KEY="<64-hex-char-32-byte-aes-256-key>"

# E-posta (Şifre sıfırlama ve bildirimler; geliştirmede konsol/Mailpit)
EMAIL_PROVIDER="smtp" # smtp | resend | console
SMTP_HOST="localhost"
SMTP_PORT="1025"
SMTP_USER=""
SMTP_PASS=""
EMAIL_FROM="Pusula <bildirim@pusula.app>"

# PWA Web Push (VAPID)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
VAPID_SUBJECT="mailto:destek@pusula.app"

# Gözlemlenebilirlik (Opsiyonel ama üretimde zorunlu)
SENTRY_DSN=""
```

### 8.3. Üretim Dağıtımı, Yedekleme ve İzleme
- **Topoloji (`docker-compose.prod.yml`):**
  1. `caddy` (otomatik HTTPS / Let's Encrypt TLS sonlandırma ve güvenlik başlıkları: HSTS, CSP, X-Frame-Options)
  2. `app` (Next.js standalone container, non-root kullanıcı)
  3. `postgres` (PostgreSQL 16, yalnızca iç Docker ağında açık, dış internete kapalı port)
  4. `backup` (günlük cron: `pg_dump -Fc` → `age` veya `gpg` ile şifreleme → harici S3-uyumlu nesne depolamaya yükleme, 30 günlük saklama + ayda bir otomatik geçici DB'ye geri yükleme doğrulama testi)
- **Sağlık ve İzleme:** `GET /api/health` veritabanı `SELECT 1` kontrolü yapar; harici uptime izleyicisi (örn. Uptime Kuma / Better Stack) ve Sentry hata alarmları yayın öncesi bağlanır.
- **Migration Politikası:** Üretimde yalnızca ileri yönlü (`expand/contract`) versiyonlu `drizzle-kit migrate` çalıştırılır; yıkıcı sütun silme işlemleri öncesinde anlık yedek alınması zorunludur.
