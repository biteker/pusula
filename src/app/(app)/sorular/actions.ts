"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  createQuestionCard,
  deleteQuestionCard,
  recordCoachSolutionAndSchedule,
  recordStudentRetryAttempt,
} from "@/server/services/questions-service";
import type {
  CreateQuestionCardInput,
  RecordCoachSolutionInput,
  StudentRetryOutcomeInput,
} from "@/domain/validation/questions";

function revalidateQuestionViews() {
  revalidatePath("/sorular");
  revalidatePath("/");
}

export async function createQuestionCardAction(
  input: CreateQuestionCardInput,
): Promise<{ ok: boolean; id?: string; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    const created = await createQuestionCard(actor, input);
    revalidateQuestionViews();
    return { ok: true, id: created.id };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Soru kaydedilemedi.",
    };
  }
}

export async function recordCoachSolutionAction(
  input: RecordCoachSolutionInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await recordCoachSolutionAndSchedule(actor, input);
    revalidateQuestionViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Çözüm kaydedilemedi.",
    };
  }
}

export async function recordStudentRetryAction(
  input: StudentRetryOutcomeInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await recordStudentRetryAttempt(actor, input);
    revalidateQuestionViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Tekrar sonucu kaydedilemedi.",
    };
  }
}

export async function deleteQuestionCardAction(
  questionCardId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await deleteQuestionCard(actor, questionCardId);
    revalidateQuestionViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Soru silinemedi.",
    };
  }
}
