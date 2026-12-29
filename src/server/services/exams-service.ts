import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import {
  examMistakes,
  mockExamScores,
  mockExams,
  questionCards,
  topics,
} from "@/db/schema";
import {
  assertPermission,
  canModifyMockExam,
  ForbiddenError,
  type UserRole,
} from "@/domain/rbac/permissions";
import type { SubjectCode } from "@/domain/curriculum/subjects";
import type { StudyPeriod } from "@/domain/validation/settings";
import {
  buildMistakeRadarSummary,
  computeExamTotals,
  type ExamFormat,
  type MistakeRadarSummary,
  type MistakeReason,
} from "@/domain/exams/net-engine";
import {
  addExamMistakeSchema,
  saveMockExamSchema,
  updateMockExamSchema,
  type AddExamMistakeInput,
  type SaveMockExamInput,
  type UpdateMockExamInput,
} from "@/domain/validation/exams";

export interface MockExamScoreDTO {
  id: string;
  subjectCode: SubjectCode;
  maxQuestions: number;
  correct: number;
  wrong: number;
  blank: number;
  net: number;
}

export interface ExamMistakeDTO {
  id: string;
  mockExamId: string;
  subjectCode: SubjectCode;
  topicId: string | null;
  topicTitle: string | null;
  mistakeReason: MistakeReason;
  questionCount: number;
  questionCardId: string | null;
  note: string | null;
}

export interface MockExamDTO {
  id: string;
  enteredByUserId: string;
  period: StudyPeriod;
  examFormat: ExamFormat;
  title: string;
  examDate: string;
  totalQuestions: number;
  totalCorrect: number;
  totalWrong: number;
  totalBlank: number;
  totalNet: number;
  sharedNote: string | null;
  scores: MockExamScoreDTO[];
  mistakes: ExamMistakeDTO[];
}

export async function createMockExam(
  actor: { id: string; role: UserRole },
  rawInput: SaveMockExamInput,
  database: AppDatabase = db,
): Promise<{ id: string; totalNet: number }> {
  assertPermission(actor.role, "exams:create");
  const parsed = saveMockExamSchema.parse(rawInput);
  const computed = computeExamTotals(parsed.examFormat, parsed.scores);

  return database.transaction(async (tx) => {
    const [exam] = await tx
      .insert(mockExams)
      .values({
        enteredByUserId: actor.id,
        period: parsed.period,
        examFormat: parsed.examFormat,
        title: parsed.title,
        examDate: parsed.examDate,
        totalQuestions: computed.totalQuestions,
        totalCorrect: computed.totalCorrect,
        totalWrong: computed.totalWrong,
        totalBlank: computed.totalBlank,
        totalNet: computed.totalNet.toFixed(2),
        sharedNote: parsed.sharedNote,
      })
      .returning({ id: mockExams.id });

    await tx.insert(mockExamScores).values(
      computed.scores.map((s) => ({
        mockExamId: exam.id,
        subjectCode: s.subjectCode,
        maxQuestions: s.maxQuestions,
        correct: s.correct,
        wrong: s.wrong,
        blank: s.blank,
        net: s.net.toFixed(2),
      })),
    );

    return { id: exam.id, totalNet: computed.totalNet };
  });
}

export async function updateMockExam(
  actor: { id: string; role: UserRole },
  rawInput: UpdateMockExamInput,
  database: AppDatabase = db,
): Promise<{ id: string; totalNet: number }> {
  const parsed = updateMockExamSchema.parse(rawInput);

  const [existing] = await database
    .select({
      id: mockExams.id,
      enteredByUserId: mockExams.enteredByUserId,
    })
    .from(mockExams)
    .where(eq(mockExams.id, parsed.examId))
    .limit(1);

  if (!existing) {
    throw new Error("Deneme kaydı bulunamadı.");
  }

  if (!canModifyMockExam(actor, existing.enteredByUserId)) {
    throw new ForbiddenError(
      "Öğrenci yalnızca kendi eklediği deneme kaydını düzenleyebilir.",
    );
  }

  const computed = computeExamTotals(parsed.examFormat, parsed.scores);

  return database.transaction(async (tx) => {
    await tx
      .update(mockExams)
      .set({
        period: parsed.period,
        examFormat: parsed.examFormat,
        title: parsed.title,
        examDate: parsed.examDate,
        totalQuestions: computed.totalQuestions,
        totalCorrect: computed.totalCorrect,
        totalWrong: computed.totalWrong,
        totalBlank: computed.totalBlank,
        totalNet: computed.totalNet.toFixed(2),
        sharedNote: parsed.sharedNote,
        updatedAt: new Date(),
      })
      .where(eq(mockExams.id, parsed.examId));

    await tx
      .delete(mockExamScores)
      .where(eq(mockExamScores.mockExamId, parsed.examId));

    await tx.insert(mockExamScores).values(
      computed.scores.map((s) => ({
        mockExamId: parsed.examId,
        subjectCode: s.subjectCode,
        maxQuestions: s.maxQuestions,
        correct: s.correct,
        wrong: s.wrong,
        blank: s.blank,
        net: s.net.toFixed(2),
      })),
    );

    return { id: parsed.examId, totalNet: computed.totalNet };
  });
}

export async function deleteMockExam(
  actor: { id: string; role: UserRole },
  examId: string,
  database: AppDatabase = db,
): Promise<void> {
  const [existing] = await database
    .select({
      id: mockExams.id,
      enteredByUserId: mockExams.enteredByUserId,
    })
    .from(mockExams)
    .where(eq(mockExams.id, examId))
    .limit(1);

  if (!existing) {
    return;
  }

  if (!canModifyMockExam(actor, existing.enteredByUserId)) {
    throw new ForbiddenError("Bu deneme kaydını silme yetkiniz yok.");
  }

  await database.delete(mockExams).where(eq(mockExams.id, examId));
}

export async function addExamMistake(
  actor: { id: string; role: UserRole },
  rawInput: AddExamMistakeInput,
  database: AppDatabase = db,
): Promise<{ id: string; questionCardId: string | null }> {
  assertPermission(actor.role, "exams:create");
  const parsed = addExamMistakeSchema.parse(rawInput);

  const [exam] = await database
    .select({
      id: mockExams.id,
      title: mockExams.title,
      enteredByUserId: mockExams.enteredByUserId,
    })
    .from(mockExams)
    .where(eq(mockExams.id, parsed.mockExamId))
    .limit(1);

  if (!exam) {
    throw new Error("Deneme bulunamadı.");
  }

  if (!canModifyMockExam(actor, exam.enteredByUserId)) {
    throw new ForbiddenError(
      "Bu denemeye hata etiketi ekleme yetkiniz bulunmuyor.",
    );
  }

  return database.transaction(async (tx) => {
    let linkedQuestionCardId: string | null = null;

    if (parsed.questionImagePath) {
      const [card] = await tx
        .insert(questionCards)
        .values({
          createdByUserId: actor.id,
          subjectCode: parsed.subjectCode,
          topicId: parsed.topicId,
          mockExamId: exam.id,
          sourceLabel: exam.title,
          questionImagePath: parsed.questionImagePath,
          studentNote: parsed.note,
          status: "ask_dad",
        })
        .returning({ id: questionCards.id });
      linkedQuestionCardId = card.id;
    }

    const [createdMistake] = await tx
      .insert(examMistakes)
      .values({
        mockExamId: exam.id,
        subjectCode: parsed.subjectCode,
        topicId: parsed.topicId,
        mistakeReason: parsed.mistakeReason,
        questionCount: parsed.questionCount,
        questionCardId: linkedQuestionCardId,
        note: parsed.note,
      })
      .returning({ id: examMistakes.id });

    return {
      id: createdMistake.id,
      questionCardId: linkedQuestionCardId,
    };
  });
}

export async function deleteExamMistake(
  actor: { id: string; role: UserRole },
  mistakeId: string,
  database: AppDatabase = db,
): Promise<void> {
  const [row] = await database
    .select({
      id: examMistakes.id,
      enteredByUserId: mockExams.enteredByUserId,
    })
    .from(examMistakes)
    .innerJoin(mockExams, eq(examMistakes.mockExamId, mockExams.id))
    .where(eq(examMistakes.id, mistakeId))
    .limit(1);

  if (!row) return;

  if (!canModifyMockExam(actor, row.enteredByUserId)) {
    throw new ForbiddenError("Bu hata kaydını silme yetkiniz yok.");
  }

  await database.delete(examMistakes).where(eq(examMistakes.id, mistakeId));
}

export async function listMockExams(
  actor: { id: string; role: UserRole },
  limit = 40,
  database: AppDatabase = db,
): Promise<MockExamDTO[]> {
  assertPermission(actor.role, "exams:read");

  const exams = await database
    .select()
    .from(mockExams)
    .orderBy(desc(mockExams.examDate), desc(mockExams.createdAt))
    .limit(limit);

  if (exams.length === 0) {
    return [];
  }

  const examIds = exams.map((e) => e.id);

  const [scoreRows, mistakeRows] = await Promise.all([
    database
      .select()
      .from(mockExamScores)
      .where(inArray(mockExamScores.mockExamId, examIds))
      .orderBy(asc(mockExamScores.subjectCode)),
    database
      .select({
        id: examMistakes.id,
        mockExamId: examMistakes.mockExamId,
        subjectCode: examMistakes.subjectCode,
        topicId: examMistakes.topicId,
        topicTitle: topics.title,
        mistakeReason: examMistakes.mistakeReason,
        questionCount: examMistakes.questionCount,
        questionCardId: examMistakes.questionCardId,
        note: examMistakes.note,
      })
      .from(examMistakes)
      .leftJoin(topics, eq(examMistakes.topicId, topics.id))
      .where(inArray(examMistakes.mockExamId, examIds)),
  ]);

  const scoresByExam = new Map<string, MockExamScoreDTO[]>();
  for (const s of scoreRows) {
    const arr = scoresByExam.get(s.mockExamId) ?? [];
    arr.push({
      id: s.id,
      subjectCode: s.subjectCode,
      maxQuestions: s.maxQuestions,
      correct: s.correct,
      wrong: s.wrong,
      blank: s.blank,
      net: Number(s.net),
    });
    scoresByExam.set(s.mockExamId, arr);
  }

  const mistakesByExam = new Map<string, ExamMistakeDTO[]>();
  for (const m of mistakeRows) {
    const arr = mistakesByExam.get(m.mockExamId) ?? [];
    arr.push(m);
    mistakesByExam.set(m.mockExamId, arr);
  }

  return exams.map((e) => ({
    id: e.id,
    enteredByUserId: e.enteredByUserId,
    period: e.period,
    examFormat: e.examFormat,
    title: e.title,
    examDate: e.examDate,
    totalQuestions: e.totalQuestions,
    totalCorrect: e.totalCorrect,
    totalWrong: e.totalWrong,
    totalBlank: e.totalBlank,
    totalNet: Number(e.totalNet),
    sharedNote: e.sharedNote,
    scores: scoresByExam.get(e.id) ?? [],
    mistakes: mistakesByExam.get(e.id) ?? [],
  }));
}

export async function getMathMistakeRadar(
  actor: { id: string; role: UserRole },
  database: AppDatabase = db,
): Promise<MistakeRadarSummary> {
  assertPermission(actor.role, "exams:read");

  const rows = await database
    .select({
      subjectCode: examMistakes.subjectCode,
      topicId: examMistakes.topicId,
      topicTitle: topics.title,
      mistakeReason: examMistakes.mistakeReason,
      questionCount: examMistakes.questionCount,
    })
    .from(examMistakes)
    .leftJoin(topics, eq(examMistakes.topicId, topics.id))
    .where(eq(examMistakes.subjectCode, "MAT"));

  return buildMistakeRadarSummary(rows, "MAT");
}
