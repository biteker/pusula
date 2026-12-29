import { z } from "zod";
import { STUDY_PERIODS } from "./settings";
import { SUBJECT_CODES } from "@/domain/curriculum/subjects";
import { EXAM_FORMATS, MISTAKE_REASONS } from "@/domain/exams/net-engine";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const safeUploadPathSchema = z
  .string()
  .trim()
  .regex(
    /^questions\/\d{4}-\d{2}\/[0-9a-f-]+\.(webp|jpg|png)$/,
    "Geçersiz soru görsel yolu",
  );

export const subjectScoreRowSchema = z.object({
  subjectCode: z.enum(SUBJECT_CODES),
  maxQuestions: z.coerce.number().int().min(1).max(200),
  correct: z.coerce.number().int().min(0).max(200),
  wrong: z.coerce.number().int().min(0).max(200),
});

export const saveMockExamSchema = z.object({
  period: z.enum(STUDY_PERIODS),
  examFormat: z.enum(EXAM_FORMATS),
  title: z
    .string()
    .trim()
    .min(2, "Deneme adı en az 2 karakter olmalıdır")
    .max(160),
  examDate: z.string().regex(isoDateRegex, "Geçerli bir sınav tarihi seçin"),
  sharedNote: z
    .string()
    .trim()
    .max(800)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  scores: z.array(subjectScoreRowSchema).min(1),
});

export const updateMockExamSchema = saveMockExamSchema.extend({
  examId: z.string().uuid(),
});

export const addExamMistakeSchema = z.object({
  mockExamId: z.string().uuid(),
  subjectCode: z.enum(SUBJECT_CODES).default("MAT"),
  topicId: z
    .string()
    .uuid()
    .optional()
    .nullable()
    .transform((v) => v ?? null),
  mistakeReason: z.enum(MISTAKE_REASONS),
  questionCount: z.coerce.number().int().min(1).max(40).default(1),
  note: z
    .string()
    .trim()
    .max(400)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  questionImagePath: safeUploadPathSchema
    .optional()
    .nullable()
    .transform((v) => v ?? null),
});

export type SaveMockExamInput = z.input<typeof saveMockExamSchema>;
export type UpdateMockExamInput = z.input<typeof updateMockExamSchema>;
export type AddExamMistakeInput = z.input<typeof addExamMistakeSchema>;
