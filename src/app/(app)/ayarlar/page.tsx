import { redirect } from "next/navigation";
import { requireAuth } from "@/server/session";
import {
  getAppSettings,
  listFamilyAccounts,
} from "@/server/services/settings-service";
import { SettingsForm } from "./settings-form";

export default async function AyarlarPage() {
  const actor = await requireAuth();
  if (actor.role !== "coach") {
    redirect("/");
  }

  const [settings, familyMembers] = await Promise.all([
    getAppSettings(),
    listFamilyAccounts(actor),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Aile &amp; Dönem Ayarları
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Pusula&apos;nın çalışma dönemini, haftalık soru hedefini ve aile hesaplarını
          buradan yönetebilirsiniz.
        </p>
      </div>

      <SettingsForm initialSettings={settings} familyMembers={familyMembers} />
    </div>
  );
}
