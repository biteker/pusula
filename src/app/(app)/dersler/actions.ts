"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  createCoachingSession,
  deleteCoachingSession,
  updateCoachingSession,
} from "@/server/services/coaching-service";
import type {
  CreateCoachingSessionInput,
  UpdateCoachingSessionInput,
} from "@/domain/validation/planning";

export async function createCoachingSessionAction(
  input: CreateCoachingSessionInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await createCoachingSession(actor, input);
    revalidatePath("/dersler");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Ders kaydı eklenemedi.",
    };
  }
}

export async function updateCoachingSessionAction(
  input: UpdateCoachingSessionInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await updateCoachingSession(actor, input);
    revalidatePath("/dersler");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Ders kaydı güncellenemedi.",
    };
  }
}

export async function deleteCoachingSessionAction(
  sessionId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await deleteCoachingSession(actor, sessionId);
    revalidatePath("/dersler");
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Ders kaydı silinemedi.",
    };
  }
}
