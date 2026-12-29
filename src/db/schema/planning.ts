import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import {
  sessionTypeEnum,
  studyPeriodEnum,
  subjectCodeEnum,
  taskStatusEnum,
  taskTypeEnum,
} from "./enums";
import { users } from "./auth";
import { topics } from "./topics";

export const resources = pgTable("resources", {
  id: uuid("id").defaultRandom().primaryKey(),
  period: studyPeriodEnum("period").notNull(),
  subjectCode: subjectCodeEnum("subject_code").notNull(),
  title: text("title").notNull(),
  publisher: text("publisher"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studyTasks = pgTable(
  "study_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    scheduledDate: date("scheduled_date").notNull(),
    taskType: taskTypeEnum("task_type").notNull(),
    subjectCode: subjectCodeEnum("subject_code").notNull(),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    resourceId: uuid("resource_id").references(() => resources.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    note: text("note"),
    targetQuestions: smallint("target_questions"),
    status: taskStatusEnum("status").notNull().default("pending"),
    solvedQuestions: smallint("solved_questions"),
    correctCount: smallint("correct_count"),
    wrongCount: smallint("wrong_count"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdByUserId: text("created_by_user_id")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("study_tasks_scheduled_date_status_idx").on(
      table.scheduledDate,
      table.status,
    ),
    check(
      "study_tasks_target_questions_non_negative",
      sql`${table.targetQuestions} IS NULL OR ${table.targetQuestions} >= 0`,
    ),
    check(
      "study_tasks_solved_questions_non_negative",
      sql`${table.solvedQuestions} IS NULL OR ${table.solvedQuestions} >= 0`,
    ),
  ],
);

export const coachingSessions = pgTable(
  "coaching_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionDate: date("session_date").notNull(),
    durationMinutes: smallint("duration_minutes"),
    sessionType: sessionTypeEnum("session_type").notNull(),
    subjectCode: subjectCodeEnum("subject_code").notNull().default("MAT"),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    sharedSummary: text("shared_summary"),
    nextStepNote: text("next_step_note"),
    coachPrivateNote: text("coach_private_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("coaching_sessions_session_date_idx").on(table.sessionDate)],
);
