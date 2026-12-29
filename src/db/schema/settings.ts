import { boolean, date, pgTable, smallint, text, timestamp } from "drizzle-orm/pg-core";
import { studyPeriodEnum } from "./enums";

export const appSettings = pgTable("app_settings", {
  id: text("id").primaryKey().default("default"),
  studentDisplayName: text("student_display_name").notNull().default("Kızım"),
  activePeriod: studyPeriodEnum("active_period").notNull().default("GRADE_7"),
  targetLgsDate: date("target_lgs_date"),
  showCountdownToStudent: boolean("show_countdown_to_student").notNull().default(false),
  weeklyQuestionGoal: smallint("weekly_question_goal").notNull().default(250),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
