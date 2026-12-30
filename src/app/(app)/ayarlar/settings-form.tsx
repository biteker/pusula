"use client";

import * as React from "react";
import { CheckCircle2, KeyRound, Sliders } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  STUDY_PERIOD_LABELS,
  STUDY_PERIODS,
  type FamilyUsername,
  type StudyPeriod,
} from "@/domain/validation/settings";
import { ROLE_DISPLAY_NAMES } from "@/domain/rbac/permissions";
import type {
  AppSettingsDTO,
  FamilyMemberSummary,
} from "@/server/services/settings-service";
import { changeFamilyPasswordAction, saveAppSettingsAction } from "./actions";
import { cn } from "@/lib/utils";

export function SettingsForm({
  initialSettings,
  familyMembers,
}: {
  initialSettings: AppSettingsDTO;
  familyMembers: FamilyMemberSummary[];
}) {
  const [studentDisplayName, setStudentDisplayName] = React.useState(
    initialSettings.studentDisplayName,
  );
  const [activePeriod, setActivePeriod] = React.useState<StudyPeriod>(
    initialSettings.activePeriod,
  );
  const [weeklyQuestionGoal, setWeeklyQuestionGoal] = React.useState<number>(
    initialSettings.weeklyQuestionGoal,
  );
  const [targetLgsDate, setTargetLgsDate] = React.useState<string>(
    initialSettings.targetLgsDate ?? "2028-06-04",
  );
  const [showCountdownToStudent, setShowCountdownToStudent] = React.useState<boolean>(
    initialSettings.showCountdownToStudent,
  );
  const [settingsStatus, setSettingsStatus] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [savingSettings, setSavingSettings] = React.useState(false);

  const [targetUsername, setTargetUsername] = React.useState<FamilyUsername>("melis");
  const [newPassword, setNewPassword] = React.useState("");
  const [passwordStatus, setPasswordStatus] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = React.useState(false);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsStatus(null);
    const res = await saveAppSettingsAction({
      studentDisplayName,
      activePeriod,
      weeklyQuestionGoal,
      targetLgsDate,
      showCountdownToStudent,
    });
    setSettingsStatus(res);
    setSavingSettings(false);
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    setPasswordStatus(null);
    const res = await changeFamilyPasswordAction({
      targetUsername,
      newPassword,
    });
    setPasswordStatus(res);
    if (res.ok) {
      setNewPassword("");
    }
    setSavingPassword(false);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-teal-700" />
            <CardTitle>Dönem &amp; Çalışma Hedefi Ayarları</CardTitle>
          </div>
          <CardDescription>
            7. sınıftan 8. sınıf LGS&apos;ye geçerken hiçbir geçmiş veri silinmez; yalnızca
            varsayılan çalışma odağı güncellenir.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSaveSettings} className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-semibold text-stone-700">
              Aktif Çalışma Dönemi
            </label>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {STUDY_PERIODS.map((period) => {
                const info = STUDY_PERIOD_LABELS[period];
                const selected = activePeriod === period;
                return (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setActivePeriod(period)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                      selected
                        ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-100/70",
                    )}
                  >
                    <span className="text-sm font-bold text-stone-900">
                      {info.short}
                    </span>
                    <span className="mt-1 text-xs leading-relaxed text-stone-600">
                      {info.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="studentDisplayName"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Öğrenci Hitap Adı
              </label>
              <input
                id="studentDisplayName"
                type="text"
                required
                maxLength={40}
                value={studentDisplayName}
                onChange={(e) => setStudentDisplayName(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="weeklyQuestionGoal"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Haftalık Soru Hedefi
              </label>
              <input
                id="weeklyQuestionGoal"
                type="number"
                min={20}
                max={3000}
                required
                value={weeklyQuestionGoal}
                onChange={(e) => setWeeklyQuestionGoal(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="targetLgsDate"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Hedef LGS Tarihi
              </label>
              <input
                id="targetLgsDate"
                type="date"
                value={targetLgsDate}
                onChange={(e) => setTargetLgsDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showCountdownToStudent}
              onChange={(e) => setShowCountdownToStudent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-stone-300 text-teal-700 focus:ring-teal-600"
            />
            <div>
              <p className="text-sm font-semibold text-stone-800">
                LGS gün sayacını öğrenci ekranında da göster
              </p>
              <p className="text-xs text-stone-600">
                7. sınıfta erken sınav stresi yaratmaması için kapalı tutulması önerilir.
              </p>
            </div>
          </label>

          {settingsStatus ? (
            <div
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold",
                settingsStatus.ok
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-900",
              )}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{settingsStatus.message}</span>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" disabled={savingSettings}>
              {savingSettings ? "Kaydediliyor..." : "Ayarları Kaydet"}
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-teal-700" />
            <CardTitle>Sabit 3 Aile Hesabı &amp; Şifre Yönetimi</CardTitle>
          </div>
          <CardDescription>
            Dışarıdan yeni kullanıcı kaydı kapalıdır. Aile üyelerinin şifresini buradan
            doğrudan yenileyebilirsiniz.
          </CardDescription>
        </CardHeader>

        <div className="mb-5 grid gap-2.5 sm:grid-cols-3">
          {familyMembers.map((member) => (
            <div
              key={member.id}
              className="rounded-xl border border-stone-200 bg-stone-50/60 p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-900">
                  {member.name}
                </span>
                <Badge variant="teal">@{member.username}</Badge>
              </div>
              <p className="mt-1 text-xs text-stone-600">
                {ROLE_DISPLAY_NAMES[member.role]}
              </p>
            </div>
          ))}
        </div>

        <form onSubmit={handlePasswordUpdate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="targetUsername"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Şifresi Değiştirilecek Hesap
              </label>
              <select
                id="targetUsername"
                value={targetUsername}
                onChange={(e) =>
                  setTargetUsername(e.target.value as FamilyUsername)
                }
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              >
                <option value="melis">melis (Öğrenci)</option>
                <option value="gulsah">gulsah (İzleyici)</option>
                <option value="huseyin">huseyin (Öğretmen &amp; Koç)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="newPassword"
                className="mb-1.5 block text-xs font-semibold text-stone-700"
              >
                Yeni Şifre (en az 6 karakter)
              </label>
              <input
                id="newPassword"
                type="password"
                minLength={6}
                required
                placeholder="Yeni şifreyi yazın"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>
          </div>

          {passwordStatus ? (
            <div
              className={cn(
                "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold",
                passwordStatus.ok
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-900",
              )}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{passwordStatus.message}</span>
            </div>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" variant="secondary" disabled={savingPassword}>
              {savingPassword ? "Güncelleniyor..." : "Şifreyi Güncelle"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
