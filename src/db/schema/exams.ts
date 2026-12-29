import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, uuid } from "drizzle-orm/pg-core";
import { mistakeReasonEnum, subjectCodeEnum } from "./enums";
import { topics } from "./topics";
import { questionCards } from "./questions";
import { mockExams } from "./exams-core";

export { mockExams, mockExamScores } from "./exams-core";

export const examMistakes = pgTable(
  "exam_mistakes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    mockExamId: uuid("mock_exam_id")
      .notNull()
      .references(() => mockExams.id, { onDelete: "cascade" }),
    subjectCode: subjectCodeEnum("subject_code").notNull(),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    mistakeReason: mistakeReasonEnum("mistake_reason").notNull(),
    questionCount: smallint("question_count").notNull().default(1),
    questionCardId: uuid("question_card_id").references(() => questionCards.id, {
      onDelete: "set null",
    }),
    note: text("note"),
  },
  (table) => [
    index("exam_mistakes_subject_reason_idx").on(
      table.subjectCode,
      table.mistakeReason,
    ),
    index("exam_mistakes_topic_idx").on(table.topicId),
    check("exam_mistakes_question_count_positive", sql`${table.questionCount} >= 1`),
  ],
);
