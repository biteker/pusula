import { z } from "zod";
import { STUDY_PERIODS } from "./settings";
import { SUBJECT_CODES } from "@/domain/curriculum/subjects";
import { SESSION_TYPES, TASK_TYPES } from "@/domain/planning/weekly-stats";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createResourceSchema = z.object({
  period: z.enum(STUDY_PERIODS),
  subjectCode: z.enum(SUBJECT_CODES),
  title: z
    .string()
    .trim()
    .min(2, "Kaynak kitap adı en az 2 karakter olmalıdır")
    .max(140),
  publisher: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const toggleResourceActiveSchema = z.object({
  resourceId: z.string().uuid(),
  isActive: z.boolean(),
});

export const createStudyTaskSchema = z.object({
  scheduledDate: z.string().regex(isoDateRegex, "Geçerli bir tarih seçin"),
  taskType: z.enum(TASK_TYPES),
  subjectCode: z.enum(SUBJECT_CODES),
  topicId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  resourceId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  title: z
    .string()
    .trim()
    .min(2, "Görev başlığı en az 2 karakter olmalıdır")
    .max(160),
  note: z
    .string()
    .trim()
    .max(400)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  targetQuestions: z
    .union([z.coerce.number().int().min(0).max(500), z.literal(""), z.null(), z.undefined()])
    .optional()
    .transform((v) => (typeof v === "number" && v > 0 ? v : null)),
});

export const completeStudyTaskSchema = z
  .object({
    taskId: z.string().uuid(),
    solvedQuestions: z
      .union([z.coerce.number().int().min(0).max(500), z.null(), z.undefined()])
      .optional()
      .transform((v) => (typeof v === "number" ? v : 0)),
    correctCount: z
      .union([z.coerce.number().int().min(0).max(500), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (typeof v === "number" ? v : null)),
    wrongCount: z
      .union([z.coerce.number().int().min(0).max(500), z.literal(""), z.null(), z.undefined()])
      .optional()
      .transform((v) => (typeof v === "number" ? v : null)),
  })
  .refine(
    (data) => {
      if (data.correctCount !== null || data.wrongCount !== null) {
        const sum = (data.correctCount ?? 0) + (data.wrongCount ?? 0);
        if (data.solvedQuestions > 0 && sum > data.solvedQuestions) {
          return false;
        }
      }
      return true;
    },
    {
      message: "Doğru ve yanlış toplamı çözülen soru sayısını aşamaz.",
    },
  );

export const moveStudyTaskSchema = z.object({
  taskId: z.string().uuid(),
  newScheduledDate: z.string().regex(isoDateRegex, "Kaydırılacak tarihi seçin"),
});

export const createCoachingSessionSchema = z.object({
  sessionDate: z.string().regex(isoDateRegex, "Geçerli bir ders tarihi seçin"),
  durationMinutes: z
    .union([z.coerce.number().int().min(5).max(360), z.literal(""), z.null(), z.undefined()])
    .optional()
    .transform((v) => (typeof v === "number" ? v : null)),
  sessionType: z.enum(SESSION_TYPES),
  subjectCode: z.enum(SUBJECT_CODES).default("MAT"),
  topicId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  title: z
    .string()
    .trim()
    .min(2, "Ders / seans başlığı en az 2 karakter olmalıdır")
    .max(160),
  sharedSummary: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  nextStepNote: z
    .string()
    .trim()
    .max(600)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  coachPrivateNote: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const updateCoachingSessionSchema = createCoachingSessionSchema.extend({
  sessionId: z.string().uuid(),
});

export type CreateResourceInput = z.input<typeof createResourceSchema>;
export type CreateStudyTaskInput = z.input<typeof createStudyTaskSchema>;
export type CompleteStudyTaskInput = z.input<typeof completeStudyTaskSchema>;
export type MoveStudyTaskInput = z.input<typeof moveStudyTaskSchema>;
export type CreateCoachingSessionInput = z.input<typeof createCoachingSessionSchema>;
export type UpdateCoachingSessionInput = z.input<typeof updateCoachingSessionSchema>;
