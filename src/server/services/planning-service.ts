import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import { resources, studyTasks, topics } from "@/db/schema";
import { assertPermission, type UserRole } from "@/domain/rbac/permissions";
import type { SubjectCode } from "@/domain/curriculum/subjects";
import type { StudyPeriod } from "@/domain/validation/settings";
import type { TaskStatus, TaskType } from "@/domain/planning/weekly-stats";
import {
  completeStudyTaskSchema,
  createResourceSchema,
  createStudyTaskSchema,
  moveStudyTaskSchema,
  toggleResourceActiveSchema,
  type CompleteStudyTaskInput,
  type CreateResourceInput,
  type CreateStudyTaskInput,
  type MoveStudyTaskInput,
} from "@/domain/validation/planning";

export interface ResourceDTO {
  id: string;
  period: StudyPeriod;
  subjectCode: SubjectCode;
  title: string;
  publisher: string | null;
  isActive: boolean;
}

export interface StudyTaskDTO {
  id: string;
  scheduledDate: string;
  taskType: TaskType;
  subjectCode: SubjectCode;
  topicId: string | null;
  topicTitle: string | null;
  resourceId: string | null;
  resourceTitle: string | null;
  title: string;
  note: string | null;
  targetQuestions: number | null;
  status: TaskStatus;
  solvedQuestions: number | null;
  correctCount: number | null;
  wrongCount: number | null;
  completedAt: Date | null;
}

export async function listResources(
  actor: { id: string; role: UserRole },
  options: { onlyActive?: boolean } = {},
  database: AppDatabase = db,
): Promise<ResourceDTO[]> {
  assertPermission(actor.role, "tasks:read");

  const query = database
    .select({
      id: resources.id,
      period: resources.period,
      subjectCode: resources.subjectCode,
      title: resources.title,
      publisher: resources.publisher,
      isActive: resources.isActive,
    })
    .from(resources);

  const rows = options.onlyActive
    ? await query
        .where(eq(resources.isActive, true))
        .orderBy(asc(resources.subjectCode), asc(resources.title))
    : await query.orderBy(
        desc(resources.isActive),
        asc(resources.subjectCode),
        asc(resources.title),
      );

  return rows;
}

export async function createResource(
  actor: { id: string; role: UserRole },
  rawInput: CreateResourceInput,
  database: AppDatabase = db,
): Promise<ResourceDTO> {
  assertPermission(actor.role, "resources:manage");
  const parsed = createResourceSchema.parse(rawInput);

  const [created] = await database
    .insert(resources)
    .values({
      period: parsed.period,
      subjectCode: parsed.subjectCode,
      title: parsed.title,
      publisher: parsed.publisher,
      isActive: true,
    })
    .returning({
      id: resources.id,
      period: resources.period,
      subjectCode: resources.subjectCode,
      title: resources.title,
      publisher: resources.publisher,
      isActive: resources.isActive,
    });

  return created;
}

export async function toggleResourceActive(
  actor: { id: string; role: UserRole },
  rawInput: { resourceId: string; isActive: boolean },
  database: AppDatabase = db,
): Promise<ResourceDTO> {
  assertPermission(actor.role, "resources:manage");
  const parsed = toggleResourceActiveSchema.parse(rawInput);

  const [updated] = await database
    .update(resources)
    .set({ isActive: parsed.isActive })
    .where(eq(resources.id, parsed.resourceId))
    .returning({
      id: resources.id,
      period: resources.period,
      subjectCode: resources.subjectCode,
      title: resources.title,
      publisher: resources.publisher,
      isActive: resources.isActive,
    });

  if (!updated) {
    throw new Error("Kaynak kitap bulunamadı.");
  }
  return updated;
}

export async function listStudyTasksInRange(
  actor: { id: string; role: UserRole },
  startDate: string,
  endDate: string,
  database: AppDatabase = db,
): Promise<StudyTaskDTO[]> {
  assertPermission(actor.role, "tasks:read");

  const rows = await database
    .select({
      id: studyTasks.id,
      scheduledDate: studyTasks.scheduledDate,
      taskType: studyTasks.taskType,
      subjectCode: studyTasks.subjectCode,
      topicId: studyTasks.topicId,
      topicTitle: topics.title,
      resourceId: studyTasks.resourceId,
      resourceTitle: resources.title,
      title: studyTasks.title,
      note: studyTasks.note,
      targetQuestions: studyTasks.targetQuestions,
      status: studyTasks.status,
      solvedQuestions: studyTasks.solvedQuestions,
      correctCount: studyTasks.correctCount,
      wrongCount: studyTasks.wrongCount,
      completedAt: studyTasks.completedAt,
    })
    .from(studyTasks)
    .leftJoin(topics, eq(studyTasks.topicId, topics.id))
    .leftJoin(resources, eq(studyTasks.resourceId, resources.id))
    .where(
      and(
        gte(studyTasks.scheduledDate, startDate),
        lte(studyTasks.scheduledDate, endDate),
      ),
    )
    .orderBy(asc(studyTasks.scheduledDate), asc(studyTasks.createdAt));

  return rows;
}

export async function createStudyTask(
  actor: { id: string; role: UserRole },
  rawInput: CreateStudyTaskInput,
  database: AppDatabase = db,
): Promise< { id: string }> {
  assertPermission(actor.role, "tasks:manage");
  const parsed = createStudyTaskSchema.parse(rawInput);

  const [created] = await database
    .insert(studyTasks)
    .values({
      scheduledDate: parsed.scheduledDate,
      taskType: parsed.taskType,
      subjectCode: parsed.subjectCode,
      topicId: parsed.topicId,
      resourceId: parsed.resourceId,
      title: parsed.title,
      note: parsed.note,
      targetQuestions: parsed.targetQuestions,
      status: "pending",
      createdByUserId: actor.id,
    })
    .returning({ id: studyTasks.id });

  return created;
}

export async function completeStudyTask(
  actor: { id: string; role: UserRole },
  rawInput: CompleteStudyTaskInput,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "tasks:complete_or_move");
  const parsed = completeStudyTaskSchema.parse(rawInput);

  const [updated] = await database
    .update(studyTasks)
    .set({
      status: "done",
      solvedQuestions: parsed.solvedQuestions,
      correctCount: parsed.correctCount,
      wrongCount: parsed.wrongCount,
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(studyTasks.id, parsed.taskId))
    .returning({ id: studyTasks.id });

  if (!updated) {
    throw new Error("Çalışma görevi bulunamadı.");
  }
}

export async function reopenStudyTask(
  actor: { id: string; role: UserRole },
  taskId: string,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "tasks:complete_or_move");

  await database
    .update(studyTasks)
    .set({
      status: "pending",
      solvedQuestions: null,
      correctCount: null,
      wrongCount: null,
      completedAt: null,
      updatedAt: new Date(),
    })
    .where(eq(studyTasks.id, taskId));
}

/**
 * Marks the original day's task as 'moved' (non-judgmental record) and creates
 * a fresh 'pending' copy on `newScheduledDate` so the student sees it ready on that day.
 */
export async function moveStudyTaskToDate(
  actor: { id: string; role: UserRole },
  rawInput: MoveStudyTaskInput,
  database: AppDatabase = db,
): Promise<{ movedFromId: string; newPendingTaskId: string }> {
  assertPermission(actor.role, "tasks:complete_or_move");
  const parsed = moveStudyTaskSchema.parse(rawInput);

  const [existing] = await database
    .select()
    .from(studyTasks)
    .where(eq(studyTasks.id, parsed.taskId))
    .limit(1);

  if (!existing) {
    throw new Error("Kaydırılacak görev bulunamadı.");
  }

  if (existing.scheduledDate === parsed.newScheduledDate) {
    throw new Error("Görev zaten seçilen günde planlı.");
  }

  await database
    .update(studyTasks)
    .set({
      status: "moved",
      updatedAt: new Date(),
    })
    .where(eq(studyTasks.id, existing.id));

  const [createdCopy] = await database
    .insert(studyTasks)
    .values({
      scheduledDate: parsed.newScheduledDate,
      taskType: existing.taskType,
      subjectCode: existing.subjectCode,
      topicId: existing.topicId,
      resourceId: existing.resourceId,
      title: existing.title,
      note: existing.note,
      targetQuestions: existing.targetQuestions,
      status: "pending",
      createdByUserId: existing.createdByUserId,
    })
    .returning({ id: studyTasks.id });

  return {
    movedFromId: existing.id,
    newPendingTaskId: createdCopy.id,
  };
}

export async function deleteStudyTask(
  actor: { id: string; role: UserRole },
  taskId: string,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "tasks:manage");
  await database.delete(studyTasks).where(eq(studyTasks.id, taskId));
}
