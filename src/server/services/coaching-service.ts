import { desc, eq } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import { coachingSessions, topics } from "@/db/schema";
import {
  assertPermission,
  canSeeCoachPrivateNotes,
  type UserRole,
} from "@/domain/rbac/permissions";
import type { SubjectCode } from "@/domain/curriculum/subjects";
import type { SessionType } from "@/domain/planning/weekly-stats";
import {
  createCoachingSessionSchema,
  updateCoachingSessionSchema,
  type CreateCoachingSessionInput,
  type UpdateCoachingSessionInput,
} from "@/domain/validation/planning";

export interface PublicCoachingSessionDTO {
  id: string;
  sessionDate: string;
  durationMinutes: number | null;
  sessionType: SessionType;
  subjectCode: SubjectCode;
  topicId: string | null;
  topicTitle: string | null;
  title: string;
  sharedSummary: string | null;
  nextStepNote: string | null;
  createdAt: Date;
}

export interface CoachCoachingSessionDTO extends PublicCoachingSessionDTO {
  coachPrivateNote: string | null;
}

export type CoachingSessionViewDTO =
  | PublicCoachingSessionDTO
  | CoachCoachingSessionDTO;

/**
 * Lists Baba-Kız study & coaching sessions.
 * PRIVACY INVARIANT (SPEC §4.2):
 * For `student` and `viewer`, `coach_private_note` is NEVER selected in SQL.
 */
export async function listCoachingSessions(
  actor: { id: string; role: UserRole },
  limit = 30,
  database: AppDatabase = db,
): Promise<CoachingSessionViewDTO[]> {
  assertPermission(actor.role, "sessions:read_shared");

  if (canSeeCoachPrivateNotes(actor.role)) {
    const rows = await database
      .select({
        id: coachingSessions.id,
        sessionDate: coachingSessions.sessionDate,
        durationMinutes: coachingSessions.durationMinutes,
        sessionType: coachingSessions.sessionType,
        subjectCode: coachingSessions.subjectCode,
        topicId: coachingSessions.topicId,
        topicTitle: topics.title,
        title: coachingSessions.title,
        sharedSummary: coachingSessions.sharedSummary,
        nextStepNote: coachingSessions.nextStepNote,
        coachPrivateNote: coachingSessions.coachPrivateNote,
        createdAt: coachingSessions.createdAt,
      })
      .from(coachingSessions)
      .leftJoin(topics, eq(coachingSessions.topicId, topics.id))
      .orderBy(desc(coachingSessions.sessionDate), desc(coachingSessions.createdAt))
      .limit(limit);

    return rows as CoachCoachingSessionDTO[];
  }

  // Strict SQL projection omitting coachPrivateNote for student & viewer
  const publicRows = await database
    .select({
      id: coachingSessions.id,
      sessionDate: coachingSessions.sessionDate,
      durationMinutes: coachingSessions.durationMinutes,
      sessionType: coachingSessions.sessionType,
      subjectCode: coachingSessions.subjectCode,
      topicId: coachingSessions.topicId,
      topicTitle: topics.title,
      title: coachingSessions.title,
      sharedSummary: coachingSessions.sharedSummary,
      nextStepNote: coachingSessions.nextStepNote,
      createdAt: coachingSessions.createdAt,
    })
    .from(coachingSessions)
    .leftJoin(topics, eq(coachingSessions.topicId, topics.id))
    .orderBy(desc(coachingSessions.sessionDate), desc(coachingSessions.createdAt))
    .limit(limit);

  return publicRows as PublicCoachingSessionDTO[];
}

export async function createCoachingSession(
  actor: { id: string; role: UserRole },
  rawInput: CreateCoachingSessionInput,
  database: AppDatabase = db,
): Promise<CoachCoachingSessionDTO> {
  assertPermission(actor.role, "sessions:manage");
  assertPermission(actor.role, "private_coach_notes:read_write");
  const parsed = createCoachingSessionSchema.parse(rawInput);

  const [created] = await database
    .insert(coachingSessions)
    .values({
      sessionDate: parsed.sessionDate,
      durationMinutes: parsed.durationMinutes,
      sessionType: parsed.sessionType,
      subjectCode: parsed.subjectCode,
      topicId: parsed.topicId,
      title: parsed.title,
      sharedSummary: parsed.sharedSummary,
      nextStepNote: parsed.nextStepNote,
      coachPrivateNote: parsed.coachPrivateNote,
    })
    .returning();

  return {
    ...created,
    topicTitle: null,
  };
}

export async function updateCoachingSession(
  actor: { id: string; role: UserRole },
  rawInput: UpdateCoachingSessionInput,
  database: AppDatabase = db,
): Promise<CoachCoachingSessionDTO> {
  assertPermission(actor.role, "sessions:manage");
  assertPermission(actor.role, "private_coach_notes:read_write");
  const parsed = updateCoachingSessionSchema.parse(rawInput);

  const [updated] = await database
    .update(coachingSessions)
    .set({
      sessionDate: parsed.sessionDate,
      durationMinutes: parsed.durationMinutes,
      sessionType: parsed.sessionType,
      subjectCode: parsed.subjectCode,
      topicId: parsed.topicId,
      title: parsed.title,
      sharedSummary: parsed.sharedSummary,
      nextStepNote: parsed.nextStepNote,
      coachPrivateNote: parsed.coachPrivateNote,
      updatedAt: new Date(),
    })
    .where(eq(coachingSessions.id, parsed.sessionId))
    .returning();

  if (!updated) {
    throw new Error("Ders / koçluk kaydı bulunamadı.");
  }

  return {
    ...updated,
    topicTitle: null,
  };
}

export async function deleteCoachingSession(
  actor: { id: string; role: UserRole },
  sessionId: string,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "sessions:manage");
  await database
    .delete(coachingSessions)
    .where(eq(coachingSessions.id, sessionId));
}
