"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  completeStudyTask,
  createResource,
  createStudyTask,
  deleteStudyTask,
  moveStudyTaskToDate,
  reopenStudyTask,
  toggleResourceActive,
} from "@/server/services/planning-service";
import type {
  CompleteStudyTaskInput,
  CreateResourceInput,
  CreateStudyTaskInput,
  MoveStudyTaskInput,
} from "@/domain/validation/planning";

function revalidatePlanningViews() {
  revalidatePath("/plan");
  revalidatePath("/");
}

export async function createResourceAction(
  input: CreateResourceInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await createResource(actor, input);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Kaynak kitap eklenemedi.",
    };
  }
}

export async function toggleResourceActiveAction(input: {
  resourceId: string;
  isActive: boolean;
}): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await toggleResourceActive(actor, input);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Kaynak durumu güncellenemedi.",
    };
  }
}

export async function createStudyTaskAction(
  input: CreateStudyTaskInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await createStudyTask(actor, input);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Çalışma görevi oluşturulamadı.",
    };
  }
}

export async function completeStudyTaskAction(
  input: CompleteStudyTaskInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await completeStudyTask(actor, input);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Görev tamamlanamadı.",
    };
  }
}

export async function reopenStudyTaskAction(
  taskId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await reopenStudyTask(actor, taskId);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Görev geri alınamadı.",
    };
  }
}

export async function moveStudyTaskAction(
  input: MoveStudyTaskInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await moveStudyTaskToDate(actor, input);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Görev başka güne kaydırılamadı.",
    };
  }
}

export async function deleteStudyTaskAction(
  taskId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await deleteStudyTask(actor, taskId);
    revalidatePlanningViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Görev silinemedi.",
    };
  }
}
