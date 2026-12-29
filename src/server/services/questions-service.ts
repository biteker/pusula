import { desc, eq } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import { questionCards, topics } from "@/db/schema";
import { assertPermission, type UserRole } from "@/domain/rbac/permissions";
import type { SubjectCode } from "@/domain/curriculum/subjects";
import {
  deriveSolvedTransition,
  deriveStudentRetryOutcome,
  type QuestionCardStatus,
} from "@/domain/questions/lifecycle";
import { getIstanbulDateString } from "@/domain/time/istanbul";
import {
  createQuestionCardSchema,
  recordCoachSolutionSchema,
  studentRetryOutcomeSchema,
  type CreateQuestionCardInput,
  type RecordCoachSolutionInput,
  type StudentRetryOutcomeInput,
} from "@/domain/validation/questions";

export interface QuestionCardDTO {
  id: string;
  createdByUserId: string;
  subjectCode: SubjectCode;
  topicId: string | null;
  topicTitle: string | null;
  mockExamId: string | null;
  sourceLabel: string | null;
  questionImagePath: string;
  studentNote: string | null;
  status: QuestionCardStatus;
  solutionNote: string | null;
  solutionImagePath: string | null;
  nextReviewDate: string | null;
  retryCount: number;
  lastReviewedAt: Date | null;
  createdAt: Date;
}

export async function listQuestionCards(
  actor: { id: string; role: UserRole },
  database: AppDatabase = db,
): Promise<QuestionCardDTO[]> {
  assertPermission(actor.role, "questions:read");

  const rows = await database
    .select({
      id: questionCards.id,
      createdByUserId: questionCards.createdByUserId,
      subjectCode: questionCards.subjectCode,
      topicId: questionCards.topicId,
      topicTitle: topics.title,
      mockExamId: questionCards.mockExamId,
      sourceLabel: questionCards.sourceLabel,
      questionImagePath: questionCards.questionImagePath,
      studentNote: questionCards.studentNote,
      status: questionCards.status,
      solutionNote: questionCards.solutionNote,
      solutionImagePath: questionCards.solutionImagePath,
      nextReviewDate: questionCards.nextReviewDate,
      retryCount: questionCards.retryCount,
      lastReviewedAt: questionCards.lastReviewedAt,
      createdAt: questionCards.createdAt,
    })
    .from(questionCards)
    .leftJoin(topics, eq(questionCards.topicId, topics.id))
    .orderBy(desc(questionCards.createdAt));

  return rows;
}

export async function createQuestionCard(
  actor: { id: string; role: UserRole },
  rawInput: CreateQuestionCardInput,
  database: AppDatabase = db,
): Promise<{ id: string }> {
  assertPermission(actor.role, "questions:create");
  const parsed = createQuestionCardSchema.parse(rawInput);

  const [created] = await database
    .insert(questionCards)
    .values({
      createdByUserId: actor.id,
      subjectCode: parsed.subjectCode,
      topicId: parsed.topicId,
      mockExamId: parsed.mockExamId,
      sourceLabel: parsed.sourceLabel,
      questionImagePath: parsed.questionImagePath,
      studentNote: parsed.studentNote,
      status: "ask_dad",
    })
    .returning({ id: questionCards.id });

  return created;
}

export async function recordCoachSolutionAndSchedule(
  actor: { id: string; role: UserRole },
  rawInput: RecordCoachSolutionInput,
  options: { todayIso?: string; database?: AppDatabase } = {},
): Promise<{ id: string; status: QuestionCardStatus; nextReviewDate: string | null }> {
  assertPermission(actor.role, "questions:solve_and_schedule");
  const parsed = recordCoachSolutionSchema.parse(rawInput);
  const database = options.database ?? db;
  const todayIso = options.todayIso ?? getIstanbulDateString();

  const transition = deriveSolvedTransition({
    todayIso,
    retryAfterDays: parsed.retryAfterDays,
  });

  const [existing] = await database
    .select({
      solutionImagePath: questionCards.solutionImagePath,
    })
    .from(questionCards)
    .where(eq(questionCards.id, parsed.questionCardId))
    .limit(1);

  if (!existing) {
    throw new Error("Soru kartı bulunamadı.");
  }

  const [updated] = await database
    .update(questionCards)
    .set({
      status: transition.status,
      solutionNote: parsed.solutionNote,
      solutionImagePath:
        parsed.solutionImagePath ?? existing.solutionImagePath,
      nextReviewDate: transition.nextReviewDate,
      lastReviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(questionCards.id, parsed.questionCardId))
    .returning({
      id: questionCards.id,
      status: questionCards.status,
      nextReviewDate: questionCards.nextReviewDate,
    });

  return updated;
}

export async function recordStudentRetryAttempt(
  actor: { id: string; role: UserRole },
  rawInput: StudentRetryOutcomeInput,
  database: AppDatabase = db,
): Promise<{ id: string; status: QuestionCardStatus; retryCount: number }> {
  assertPermission(actor.role, "questions:retry_attempt");
  const parsed = studentRetryOutcomeSchema.parse(rawInput);

  const [existing] = await database
    .select({ retryCount: questionCards.retryCount })
    .from(questionCards)
    .where(eq(questionCards.id, parsed.questionCardId))
    .limit(1);

  if (!existing) {
    throw new Error("Soru kartı bulunamadı.");
  }

  const outcome = deriveStudentRetryOutcome({
    currentRetryCount: existing.retryCount,
    succeededAlone: parsed.succeededAlone,
  });

  const [updated] = await database
    .update(questionCards)
    .set({
      status: outcome.status,
      nextReviewDate: outcome.nextReviewDate,
      retryCount: outcome.retryCount,
      lastReviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(questionCards.id, parsed.questionCardId))
    .returning({
      id: questionCards.id,
      status: questionCards.status,
      retryCount: questionCards.retryCount,
    });

  return updated;
}

export async function deleteQuestionCard(
  actor: { id: string; role: UserRole },
  questionCardId: string,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "questions:solve_and_schedule");
  await database
    .delete(questionCards)
    .where(eq(questionCards.id, questionCardId));
}
