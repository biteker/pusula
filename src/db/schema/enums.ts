import { pgEnum } from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["coach", "student", "viewer"]);

export const studyPeriodEnum = pgEnum("study_period", [
  "GRADE_7",
  "SUMMER_7_TO_8",
  "GRADE_8_LGS",
]);

export const subjectCodeEnum = pgEnum("subject_code", [
  "MAT",
  "FEN",
  "TUR",
  "SOS_INK",
  "DIN",
  "ING",
]);

export const topicStatusEnum = pgEnum("topic_status", [
  "not_started",
  "in_progress",
  "mastered",
]);

export const taskTypeEnum = pgEnum("task_type", [
  "topic_study",
  "question_practice",
  "reading_paragraph",
  "exam_review",
]);

export const taskStatusEnum = pgEnum("task_status", [
  "pending",
  "done",
  "moved",
]);

export const questionCardStatusEnum = pgEnum("question_card_status", [
  "ask_dad",
  "solved",
  "retry_scheduled",
  "mastered",
]);

export const sessionTypeEnum = pgEnum("session_type", [
  "math_lesson",
  "lgs_coaching",
]);

export const examFormatEnum = pgEnum("exam_format", [
  "FULL_LGS",
  "GRADE7_TRIAL",
  "BRANCH_TRIAL",
]);

export const mistakeReasonEnum = pgEnum("mistake_reason", [
  "concept_gap",
  "reasoning_new_gen",
  "careless_calculation",
  "misread_question",
  "time_pressure",
]);
