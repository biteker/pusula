import { and, asc, count, eq, sql } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import { topics } from "@/db/schema";
import {
  assertPermission,
  canSeeCoachPrivateNotes,
  type UserRole,
} from "@/domain/rbac/permissions";
import {
  DEFAULT_CURRICULUM_TOPICS,
  type CurriculumPeriod,
} from "@/domain/curriculum/default-topics";
import {
  deriveMathTopicStatus,
  type SubjectCode,
  type TopicStatus,
} from "@/domain/curriculum/subjects";
import {
  createTopicSchema,
  editTopicSchema,
  toggleNeedsReviewSchema,
  updateGeneralTopicStatusSchema,
  updateMathMasterySchema,
  updateTopicCoachNoteSchema,
  type CreateTopicInput,
  type EditTopicInput,
  type UpdateMathMasteryInput,
} from "@/domain/validation/curriculum";

export interface PublicTopicDTO {
  id: string;
  period: CurriculumPeriod;
  subjectCode: SubjectCode;
  themeTitle: string;
  title: string;
  sortOrder: number;
  status: TopicStatus;
  conceptLearned: boolean;
  basicSolved: boolean;
  newGenSolved: boolean;
  needsReview: boolean;
}

export interface CoachTopicDTO extends PublicTopicDTO {
  coachNote: string | null;
}

export type TopicViewDTO = PublicTopicDTO | CoachTopicDTO;

/**
 * Idempotently seeds the 7th Grade (Maarif Modeli) and 8th Grade LGS topics
 * without overwriting existing mastery progress.
 */
export async function seedDefaultTopics(
  database: AppDatabase = db,
): Promise<{ inserted: number }> {
  const existing = await database
    .select({
      period: topics.period,
      subjectCode: topics.subjectCode,
      title: topics.title,
    })
    .from(topics);

  const existingKeys = new Set(
    existing.map((r) => `${r.period}::${r.subjectCode}::${r.title}`),
  );

  const missing = DEFAULT_CURRICULUM_TOPICS.filter(
    (entry) =>
      !existingKeys.has(`${entry.period}::${entry.subjectCode}::${entry.title}`),
  );

  if (missing.length === 0) {
    return { inserted: 0 };
  }

  await database.insert(topics).values(
    missing.map((m) => ({
      period: m.period,
      subjectCode: m.subjectCode,
      themeTitle: m.themeTitle,
      title: m.title,
      sortOrder: m.sortOrder,
    })),
  );

  return { inserted: missing.length };
}

/**
 * Lists topics for a curriculum period (`GRADE_7` or `GRADE_8_LGS`).
 * PRIVACY INVARIANT (SPEC §4.2):
 * For `student` and `viewer`, `topics.coachNote` is NEVER included in the SQL SELECT projection.
 */
export async function listTopicsByPeriod(
  actor: { id: string; role: UserRole },
  period: CurriculumPeriod,
  subjectCode?: SubjectCode,
  database: AppDatabase = db,
): Promise<TopicViewDTO[]> {
  assertPermission(actor.role, "curriculum:read");

  const whereClause = subjectCode
    ? and(eq(topics.period, period), eq(topics.subjectCode, subjectCode))
    : eq(topics.period, period);

  if (canSeeCoachPrivateNotes(actor.role)) {
    const rows = await database
      .select({
        id: topics.id,
        period: topics.period,
        subjectCode: topics.subjectCode,
        themeTitle: topics.themeTitle,
        title: topics.title,
        sortOrder: topics.sortOrder,
        status: topics.status,
        conceptLearned: topics.conceptLearned,
        basicSolved: topics.basicSolved,
        newGenSolved: topics.newGenSolved,
        needsReview: topics.needsReview,
        coachNote: topics.coachNote,
      })
      .from(topics)
      .where(whereClause)
      .orderBy(asc(topics.subjectCode), asc(topics.sortOrder), asc(topics.createdAt));

    return rows as CoachTopicDTO[];
  }

  // Strict SQL projection omitting topics.coachNote for student & viewer
  const publicRows = await database
    .select({
      id: topics.id,
      period: topics.period,
      subjectCode: topics.subjectCode,
      themeTitle: topics.themeTitle,
      title: topics.title,
      sortOrder: topics.sortOrder,
      status: topics.status,
      conceptLearned: topics.conceptLearned,
      basicSolved: topics.basicSolved,
      newGenSolved: topics.newGenSolved,
      needsReview: topics.needsReview,
    })
    .from(topics)
    .where(whereClause)
    .orderBy(asc(topics.subjectCode), asc(topics.sortOrder), asc(topics.createdAt));

  return publicRows as PublicTopicDTO[];
}

export async function updateMathTopicMastery(
  actor: { id: string; role: UserRole },
  rawInput: UpdateMathMasteryInput,
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  const parsed = updateMathMasterySchema.parse(rawInput);

  const derivedStatus = deriveMathTopicStatus({
    conceptLearned: parsed.conceptLearned,
    basicSolved: parsed.basicSolved,
    newGenSolved: parsed.newGenSolved,
  });

  const [updated] = await database
    .update(topics)
    .set({
      conceptLearned: parsed.conceptLearned,
      basicSolved: parsed.basicSolved,
      newGenSolved: parsed.newGenSolved,
      status: derivedStatus,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, parsed.topicId))
    .returning();

  if (!updated) {
    throw new Error("Konu bulunamadı.");
  }

  return updated as CoachTopicDTO;
}

export async function updateGeneralTopicStatus(
  actor: { id: string; role: UserRole },
  rawInput: { topicId: string; status: TopicStatus },
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  const parsed = updateGeneralTopicStatusSchema.parse(rawInput);

  const [updated] = await database
    .update(topics)
    .set({
      status: parsed.status,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, parsed.topicId))
    .returning();

  if (!updated) {
    throw new Error("Konu bulunamadı.");
  }

  return updated as CoachTopicDTO;
}

export async function setTopicNeedsReview(
  actor: { id: string; role: UserRole },
  rawInput: { topicId: string; needsReview: boolean },
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  const parsed = toggleNeedsReviewSchema.parse(rawInput);

  const [updated] = await database
    .update(topics)
    .set({
      needsReview: parsed.needsReview,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, parsed.topicId))
    .returning();

  if (!updated) {
    throw new Error("Konu bulunamadı.");
  }

  return updated as CoachTopicDTO;
}

export async function saveTopicCoachNote(
  actor: { id: string; role: UserRole },
  rawInput: { topicId: string; coachNote: string | null },
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  assertPermission(actor.role, "private_coach_notes:read_write");
  const parsed = updateTopicCoachNoteSchema.parse(rawInput);

  const [updated] = await database
    .update(topics)
    .set({
      coachNote: parsed.coachNote,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, parsed.topicId))
    .returning();

  if (!updated) {
    throw new Error("Konu bulunamadı.");
  }

  return updated as CoachTopicDTO;
}

export async function createTopic(
  actor: { id: string; role: UserRole },
  rawInput: CreateTopicInput,
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  const parsed = createTopicSchema.parse(rawInput);

  let nextOrder = parsed.sortOrder;
  if (nextOrder === undefined) {
    const [{ maxOrder }] = await database
      .select({
        maxOrder: sql<number>`COALESCE(MAX(${topics.sortOrder}), 0)`,
      })
      .from(topics)
      .where(
        and(
          eq(topics.period, parsed.period),
          eq(topics.subjectCode, parsed.subjectCode),
        ),
      );
    nextOrder = Number(maxOrder ?? 0) + 1;
  }

  const [created] = await database
    .insert(topics)
    .values({
      period: parsed.period,
      subjectCode: parsed.subjectCode,
      themeTitle: parsed.themeTitle,
      title: parsed.title,
      sortOrder: nextOrder,
    })
    .returning();

  return created as CoachTopicDTO;
}

export async function editTopic(
  actor: { id: string; role: UserRole },
  rawInput: EditTopicInput,
  database: AppDatabase = db,
): Promise<CoachTopicDTO> {
  assertPermission(actor.role, "curriculum:manage");
  const parsed = editTopicSchema.parse(rawInput);

  const [updated] = await database
    .update(topics)
    .set({
      themeTitle: parsed.themeTitle,
      title: parsed.title,
      sortOrder: parsed.sortOrder,
      updatedAt: new Date(),
    })
    .where(eq(topics.id, parsed.topicId))
    .returning();

  if (!updated) {
    throw new Error("Konu bulunamadı.");
  }

  return updated as CoachTopicDTO;
}

export async function countTopicsInDatabase(
  database: AppDatabase = db,
): Promise<number> {
  const [row] = await database.select({ total: count() }).from(topics);
  return Number(row?.total ?? 0);
}
