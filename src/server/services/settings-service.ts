import { and, asc, eq } from "drizzle-orm";
import { db, type AppDatabase } from "@/db";
import { accounts, appSettings, sessions, users } from "@/db/schema";
import { assertPermission, type UserRole } from "@/domain/rbac/permissions";
import {
  updateAppSettingsSchema,
  updateFamilyPasswordSchema,
  type StudyPeriod,
  type UpdateAppSettingsInput,
  type UpdateFamilyPasswordInput,
} from "@/domain/validation/settings";
import { hashPasswordForAccount } from "@/server/auth";

export interface AppSettingsDTO {
  id: string;
  studentDisplayName: string;
  activePeriod: StudyPeriod;
  targetLgsDate: string | null;
  showCountdownToStudent: boolean;
  weeklyQuestionGoal: number;
  updatedAt: Date;
}

export interface FamilyMemberSummary {
  id: string;
  username: string;
  name: string;
  role: UserRole;
}

const DEFAULT_SETTINGS_ID = "default";

export async function getAppSettings(database: AppDatabase = db): Promise<AppSettingsDTO> {
  const existing = await database
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, DEFAULT_SETTINGS_ID))
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const [created] = await database
    .insert(appSettings)
    .values({
      id: DEFAULT_SETTINGS_ID,
      studentDisplayName: process.env.SEED_STUDENT_NAME?.trim() || "Kızım",
      activePeriod: "GRADE_7",
      targetLgsDate: "2028-06-04",
      showCountdownToStudent: false,
      weeklyQuestionGoal: 250,
    })
    .onConflictDoNothing()
    .returning();

  if (created) {
    return created;
  }

  const retry = await database
    .select()
    .from(appSettings)
    .where(eq(appSettings.id, DEFAULT_SETTINGS_ID))
    .limit(1);
  return retry[0];
}

export async function updateAppSettings(
  actor: { id: string; role: UserRole },
  rawInput: UpdateAppSettingsInput,
  database: AppDatabase = db,
): Promise<AppSettingsDTO> {
  assertPermission(actor.role, "settings:manage");
  const parsed = updateAppSettingsSchema.parse(rawInput);

  await getAppSettings(database);

  const [updated] = await database
    .update(appSettings)
    .set({
      studentDisplayName: parsed.studentDisplayName,
      activePeriod: parsed.activePeriod,
      weeklyQuestionGoal: parsed.weeklyQuestionGoal,
      targetLgsDate: parsed.targetLgsDate,
      showCountdownToStudent: parsed.showCountdownToStudent,
      updatedAt: new Date(),
    })
    .where(eq(appSettings.id, DEFAULT_SETTINGS_ID))
    .returning();

  // Also sync student user's display name if studentDisplayName changed
  await database
    .update(users)
    .set({
      name: parsed.studentDisplayName,
      updatedAt: new Date(),
    })
    .where(eq(users.username, "melis"));

  return updated;
}

export async function listFamilyAccounts(
  actor: { id: string; role: UserRole },
  database: AppDatabase = db,
): Promise<FamilyMemberSummary[]> {
  assertPermission(actor.role, "settings:manage");
  const rows = await database
    .select({
      id: users.id,
      username: users.username,
      name: users.name,
      role: users.role,
    })
    .from(users)
    .orderBy(asc(users.createdAt));
  return rows;
}

export async function updateFamilyMemberPassword(
  actor: { id: string; role: UserRole },
  rawInput: UpdateFamilyPasswordInput,
  database: AppDatabase = db,
): Promise<void> {
  assertPermission(actor.role, "settings:manage");
  const parsed = updateFamilyPasswordSchema.parse(rawInput);

  const [targetUser] = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, parsed.targetUsername))
    .limit(1);

  if (!targetUser) {
    throw new Error(`Kullanıcı bulunamadı: ${parsed.targetUsername}`);
  }

  const passwordHash = await hashPasswordForAccount(parsed.newPassword);

  const updatedAccounts = await database
    .update(accounts)
    .set({
      password: passwordHash,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(accounts.userId, targetUser.id),
        eq(accounts.providerId, "credential"),
      ),
    )
    .returning({ id: accounts.id });

  if (updatedAccounts.length === 0) {
    await database.insert(accounts).values({
      id: `acc-${targetUser.id}`,
      accountId: targetUser.id,
      providerId: "credential",
      userId: targetUser.id,
      password: passwordHash,
    });
  }

  // If coach changed someone else's password, revoke their old sessions so the new password takes effect cleanly
  if (targetUser.id !== actor.id) {
    await database.delete(sessions).where(eq(sessions.userId, targetUser.id));
  }
}
