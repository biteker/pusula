import { z } from "zod";
import { SUBJECT_CODES } from "@/domain/curriculum/subjects";

const safeUploadPathSchema = z
  .string()
  .trim()
  .regex(
    /^questions\/\d{4}-\d{2}\/[0-9a-f-]+\.(webp|jpg|png)$/,
    "Geçersiz soru görsel yolu",
  );

export const createQuestionCardSchema = z.object({
  subjectCode: z.enum(SUBJECT_CODES).default("MAT"),
  topicId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  mockExamId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  sourceLabel: z
    .string()
    .trim()
    .max(120)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  questionImagePath: safeUploadPathSchema,
  studentNote: z
    .string()
    .trim()
    .max(600)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const recordCoachSolutionSchema = z.object({
  questionCardId: z.string().uuid(),
  solutionNote: z
    .string()
    .trim()
    .max(1500)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  solutionImagePath: safeUploadPathSchema
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  retryAfterDays: z
    .union([z.coerce.number().int().min(1).max(180), z.literal(0), z.null(), z.undefined()])
    .optional()
    .transform((v) => (typeof v === "number" && v > 0 ? v : null)),
});

export const studentRetryOutcomeSchema = z.object({
  questionCardId: z.string().uuid(),
  succeededAlone: z.boolean(),
});

export type CreateQuestionCardInput = z.input<typeof createQuestionCardSchema>;
export type RecordCoachSolutionInput = z.input<typeof recordCoachSolutionSchema>;
export type StudentRetryOutcomeInput = z.input<typeof studentRetryOutcomeSchema>;
