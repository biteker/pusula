"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  createTopic,
  editTopic,
  saveTopicCoachNote,
  setTopicNeedsReview,
  updateGeneralTopicStatus,
  updateMathTopicMastery,
  type CoachTopicDTO,
} from "@/server/services/curriculum-service";
import type { TopicStatus } from "@/domain/curriculum/subjects";
import type {
  CreateTopicInput,
  EditTopicInput,
  UpdateMathMasteryInput,
} from "@/domain/validation/curriculum";

export async function updateMathMasteryAction(
  input: UpdateMathMasteryInput,
): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await updateMathTopicMastery(actor, input);
    revalidatePath("/konular");
    revalidatePath("/");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Ustalık güncellenemedi.",
    };
  }
}

export async function updateGeneralTopicStatusAction(input: {
  topicId: string;
  status: TopicStatus;
}): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await updateGeneralTopicStatus(actor, input);
    revalidatePath("/konular");
    revalidatePath("/");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Konu durumu güncellenemedi.",
    };
  }
}

export async function toggleNeedsReviewAction(input: {
  topicId: string;
  needsReview: boolean;
}): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await setTopicNeedsReview(actor, input);
    revalidatePath("/konular");
    revalidatePath("/");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Tekrar bayrağı güncellenemedi.",
    };
  }
}

export async function saveTopicCoachNoteAction(input: {
  topicId: string;
  coachNote: string | null;
}): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await saveTopicCoachNote(actor, input);
    revalidatePath("/konular");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Not kaydedilemedi.",
    };
  }
}

export async function createTopicAction(
  input: CreateTopicInput,
): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await createTopic(actor, input);
    revalidatePath("/konular");
    revalidatePath("/");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Yeni konu eklenemedi.",
    };
  }
}

export async function editTopicAction(
  input: EditTopicInput,
): Promise<{ ok: boolean; topic?: CoachTopicDTO; message?: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    const topic = await editTopic(actor, input);
    revalidatePath("/konular");
    return { ok: true, topic };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Konu düzenlenemedi.",
    };
  }
}
