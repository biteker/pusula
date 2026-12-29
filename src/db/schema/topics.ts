import {
  boolean,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { studyPeriodEnum, subjectCodeEnum, topicStatusEnum } from "./enums";

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    period: studyPeriodEnum("period").notNull(),
    subjectCode: subjectCodeEnum("subject_code").notNull(),
    themeTitle: text("theme_title").notNull(),
    title: text("title").notNull(),
    sortOrder: smallint("sort_order").notNull().default(0),
    status: topicStatusEnum("status").notNull().default("not_started"),
    conceptLearned: boolean("concept_learned").notNull().default(false),
    basicSolved: boolean("basic_solved").notNull().default(false),
    newGenSolved: boolean("new_gen_solved").notNull().default(false),
    needsReview: boolean("needs_review").notNull().default(false),
    coachNote: text("coach_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("topics_period_subject_sort_idx").on(
      table.period,
      table.subjectCode,
      table.sortOrder,
    ),
  ],
);
