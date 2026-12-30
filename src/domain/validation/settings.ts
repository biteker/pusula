import { z } from "zod";

export const STUDY_PERIODS = ["GRADE_7", "SUMMER_7_TO_8", "GRADE_8_LGS"] as const;
export type StudyPeriod = (typeof STUDY_PERIODS)[number];

export const STUDY_PERIOD_LABELS: Record<
  StudyPeriod,
  { short: string; title: string; subtitle: string }
> = {
  GRADE_7: {
    short: "7. Sınıf",
    title: "7. Sınıf — Temel Atma & Alışkanlık",
    subtitle: "Türkiye Yüzyılı Maarif Modeli konularını sağlamlaştırma ve düzenli soru temposu",
  },
  SUMMER_7_TO_8: {
    short: "7 → 8 Yaz Kampı",
    title: "7 → 8 Yaz Köprü Kampı",
    subtitle: "7. sınıf eksik kapatma ve 8. sınıf ilk konularına yumuşak giriş",
  },
  GRADE_8_LGS: {
    short: "8. Sınıf LGS",
    title: "8. Sınıf — LGS Maratonu",
    subtitle: "Yeni nesil muhakeme, düzenli denemeler ve yoğun Yanlış Defteri döngüsü",
  },
};

export const FAMILY_USERNAMES = ["huseyin", "melis", "gulsah"] as const;
export type FamilyUsername = (typeof FAMILY_USERNAMES)[number];

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Kullanıcı adı gerekli")
    .max(32, "Kullanıcı adı çok uzun"),
  password: z.string().min(4, "Şifre en az 4 karakter olmalıdır").max(128),
});

export const updateAppSettingsSchema = z.object({
  studentDisplayName: z
    .string()
    .trim()
    .min(1, "Öğrenci hitap adı boş bırakılamaz")
    .max(40, "En fazla 40 karakter"),
  activePeriod: z.enum(STUDY_PERIODS),
  weeklyQuestionGoal: z.coerce
    .number()
    .int()
    .min(20, "Haftalık hedef en az 20 soru olmalıdır")
    .max(3000, "Haftalık hedef en fazla 3000 soru olabilir"),
  targetLgsDate: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
      message: "Tarih YYYY-AA-GG formatında olmalıdır",
    }),
  showCountdownToStudent: z.boolean(),
});

export const updateFamilyPasswordSchema = z.object({
  targetUsername: z.enum(FAMILY_USERNAMES),
  newPassword: z
    .string()
    .min(6, "Yeni şifre en az 6 karakter olmalıdır")
    .max(128, "Şifre çok uzun"),
});

export type UpdateAppSettingsInput = z.infer<typeof updateAppSettingsSchema>;
export type UpdateFamilyPasswordInput = z.infer<typeof updateFamilyPasswordSchema>;
