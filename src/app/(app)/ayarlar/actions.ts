"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/server/session";
import {
  updateAppSettings,
  updateFamilyMemberPassword,
} from "@/server/services/settings-service";
import type {
  UpdateAppSettingsInput,
  UpdateFamilyPasswordInput,
} from "@/domain/validation/settings";

export async function saveAppSettingsAction(
  input: UpdateAppSettingsInput,
): Promise<{ ok: boolean; message: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await updateAppSettings(actor, input);
    revalidatePath("/", "layout");
    return { ok: true, message: "Çalışma dönemi ve hedef ayarları kaydedildi." };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Ayarlar kaydedilirken hata oluştu.";
    return { ok: false, message };
  }
}

export async function changeFamilyPasswordAction(
  input: UpdateFamilyPasswordInput,
): Promise<{ ok: boolean; message: string }> {
  try {
    const actor = await requireAuth(["coach"]);
    await updateFamilyMemberPassword(actor, input);
    return {
      ok: true,
      message: `'${input.targetUsername}' hesabının şifresi güncellendi.`,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Şifre güncellenirken hata oluştu.";
    return { ok: false, message };
  }
}
