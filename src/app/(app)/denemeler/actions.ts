"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  addExamMistake,
  createMockExam,
  deleteExamMistake,
  deleteMockExam,
  updateMockExam,
} from "@/server/services/exams-service";
import type {
  AddExamMistakeInput,
  SaveMockExamInput,
  UpdateMockExamInput,
} from "@/domain/validation/exams";

function revalidateExamViews() {
  revalidatePath("/denemeler");
  revalidatePath("/sorular");
  revalidatePath("/");
}

export async function createMockExamAction(
  input: SaveMockExamInput,
): Promise<{ ok: boolean; id?: string; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    const created = await createMockExam(actor, input);
    revalidateExamViews();
    return { ok: true, id: created.id };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Deneme kaydedilemedi.",
    };
  }
}

export async function updateMockExamAction(
  input: UpdateMockExamInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await updateMockExam(actor, input);
    revalidateExamViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Deneme güncellenemedi.",
    };
  }
}

export async function deleteMockExamAction(
  examId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await deleteMockExam(actor, examId);
    revalidateExamViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Deneme silinemedi.",
    };
  }
}

export async function addExamMistakeAction(
  input: AddExamMistakeInput,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await addExamMistake(actor, input);
    revalidateExamViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Hata etiketi eklenemedi.",
    };
  }
}

export async function deleteExamMistakeAction(
  mistakeId: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const actor = await requireAuth(["coach", "student"]);
    await deleteExamMistake(actor, mistakeId);
    revalidateExamViews();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Hata etiketi silinemedi.",
    };
  }
}
