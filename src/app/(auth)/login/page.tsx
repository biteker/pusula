import { redirect } from "next/navigation";
import { getOptionalSession } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const actor = await getOptionalSession();
  if (actor) {
    redirect("/");
  }

  let studentDisplayName = "Kızım";
  try {
    const settings = await getAppSettings();
    studentDisplayName = settings.studentDisplayName;
  } catch {
    // Fallback if DB is not seeded yet
  }

  return <LoginForm studentDisplayName={studentDisplayName} />;
}
