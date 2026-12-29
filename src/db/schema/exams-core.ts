import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { examFormatEnum, studyPeriodEnum, subjectCodeEnum } from "./enums";
import { users } from "./auth";

export const mockExams = pgTable(
  "mock_exams",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    enteredByUserId: text("entered_by_user_id")
      .notNull()
      .references(() => users.id),
    period: studyPeriodEnum("period").notNull(),
    examFormat: examFormatEnum("exam_format").notNull(),
    title: text("title").notNull(),
    examDate: date("exam_date").notNull(),
    totalQuestions: smallint("total_questions").notNull(),
    totalCorrect: smallint("total_correct").notNull(),
    totalWrong: smallint("total_wrong").notNull(),
    totalBlank: smallint("total_blank").notNull(),
    totalNet: numeric("total_net", { precision: 6, scale: 2 }).notNull(),
    sharedNote: text("shared_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("mock_exams_exam_date_idx").on(table.examDate),
    check(
      "mock_exams_counts_valid",
      sql`${table.totalCorrect} >= 0 AND ${table.totalWrong} >= 0 AND ${table.totalBlank} >= 0 AND ${table.totalCorrect} + ${table.totalWrong} + ${table.totalBlank} = ${table.totalQuestions}`,
    ),
  ],
);

export const mockExamScores = pgTable(
  "mock_exam_scores",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mockExamId: uuid("mock_exam_id")
      .notNull()
      .references(() => mockExams.id, { onDelete: "cascade" }),
    subjectCode: subjectCodeEnum("subject_code").notNull(),
    maxQuestions: smallint("max_questions").notNull(),
    correct: smallint("correct").notNull(),
    wrong: smallint("wrong").notNull(),
    blank: smallint("blank").notNull(),
    net: numeric("net", { precision: 5, scale: 2 }).notNull(),
  },
  (table) => [
    uniqueIndex("mock_exam_scores_exam_subject_uniq").on(
      table.mockExamId,
      table.subjectCode,
    ),
    check(
      "mock_exam_scores_counts_valid",
      sql`${table.correct} >= 0 AND ${table.wrong} >= 0 AND ${table.blank} >= 0 AND ${table.correct} + ${table.wrong} + ${table.blank} = ${table.maxQuestions}`,
    ),
  ],
);
