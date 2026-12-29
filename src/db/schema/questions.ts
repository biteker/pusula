import {
  date,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { questionCardStatusEnum, subjectCodeEnum } from "./enums";
import { users } from "./auth";
import { topics } from "./topics";
import { mockExams } from "./exams-core";

export const questionCards = pgTable(
  "question_cards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id),
    subjectCode: subjectCodeEnum("subject_code").notNull().default("MAT"),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    mockExamId: uuid("mock_exam_id").references(() => mockExams.id, {
      onDelete: "set null",
    }),
    sourceLabel: text("source_label"),
    questionImagePath: text("question_image_path").notNull(),
    studentNote: text("student_note"),
    status: questionCardStatusEnum("status").notNull().default("ask_dad"),
    solutionNote: text("solution_note"),
    solutionImagePath: text("solution_image_path"),
    nextReviewDate: date("next_review_date"),
    retryCount: smallint("retry_count").notNull().default(0),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("question_cards_status_next_review_idx").on(
      table.status,
      table.nextReviewDate,
    ),
    index("question_cards_subject_topic_idx").on(
      table.subjectCode,
      table.topicId,
    ),
  ],
);
