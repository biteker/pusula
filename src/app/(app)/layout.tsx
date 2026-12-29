import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import { daysUntilIso, getIstanbulDateString } from "@/domain/time/istanbul";
import { AppShell } from "@/components/layout/app-shell";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requireAuth();
  const settings = await getAppSettings();

  const shouldShowCountdown =
    settings.targetLgsDate !== null &&
    (actor.role !== "student" || settings.showCountdownToStudent);

  const countdownDays =
    shouldShowCountdown && settings.targetLgsDate
      ? daysUntilIso(getIstanbulDateString(), settings.targetLgsDate)
      : null;

  return (
    <AppShell
      actor={actor}
      activePeriod={settings.activePeriod}
      studentDisplayName={settings.studentDisplayName}
      countdownDays={countdownDays}
    >
      {children}
    </AppShell>
  );
}
