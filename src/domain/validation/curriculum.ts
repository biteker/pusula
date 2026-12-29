import { z } from "zod";
import { SUBJECT_CODES, TOPIC_STATUSES } from "@/domain/curriculum/subjects";

export const CURRICULUM_PERIODS = ["GRADE_7", "GRADE_8_LGS"] as const;

export const updateMathMasterySchema = z.object({
  topicId: z.string().uuid(),
  conceptLearned: z.boolean(),
  basicSolved: z.boolean(),
  newGenSolved: z.boolean(),
});

export const updateGeneralTopicStatusSchema = z.object({
  topicId: z.string().uuid(),
  status: z.enum(TOPIC_STATUSES),
});

export const toggleNeedsReviewSchema = z.object({
  topicId: z.string().uuid(),
  needsReview: z.boolean(),
});

export const updateTopicCoachNoteSchema = z.object({
  topicId: z.string().uuid(),
  coachNote: z
    .string()
    .max(1000, "Koç notu en fazla 1000 karakter olabilir")
    .nullable()
    .transform((v) => (v && v.trim().length > 0 ? v.trim() : null)),
});

export const createTopicSchema = z.object({
  period: z.enum(CURRICULUM_PERIODS),
  subjectCode: z.enum(SUBJECT_CODES),
  themeTitle: z
    .string()
    .trim()
    .min(2, "Ünite / tema adı en az 2 karakter olmalıdır")
    .max(120),
  title: z
    .string()
    .trim()
    .min(2, "Konu başlığı en az 2 karakter olmalıdır")
    .max(160),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

export const editTopicSchema = z.object({
  topicId: z.string().uuid(),
  themeTitle: z
    .string()
    .trim()
    .min(2, "Ünite / tema adı en az 2 karakter olmalıdır")
    .max(120),
  title: z
    .string()
    .trim()
    .min(2, "Konu başlığı en az 2 karakter olmalıdır")
    .max(160),
  sortOrder: z.coerce.number().int().min(0).max(999),
});

export type UpdateMathMasteryInput = z.infer<typeof updateMathMasterySchema>;
export type CreateTopicInput = z.infer<typeof createTopicSchema>;
export type EditTopicInput = z.infer<typeof editTopicSchema>;
