import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData } from "../scripts/seed";
import { auth } from "@/server/auth";
import { checkDatabaseHealth } from "@/server/services/health-service";
import {
  getAppSettings,
  updateAppSettings,
  updateFamilyMemberPassword,
} from "@/server/services/settings-service";
import { ForbiddenError } from "@/domain/rbac/permissions";

describe("Phase 0 — Database, 3 Fixed Family Accounts, Closed Registration & Settings RBAC", () => {
  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData({
      coachPassword: "TestCoachPassword123!",
      studentPassword: "TestStudentPassword123!",
      viewerPassword: "TestViewerPassword123!",
      studentName: "Elif",
      overwritePasswords: true,
    });
  });

  it("passes database health check", async () => {
    const health = await checkDatabaseHealth();
    expect(health.ok).toBe(true);
  });

  it("allows huseyin, melis, and gulsah to sign in with their usernames and roles", async () => {
    const babaLogin = await auth.api.signInUsername({
      body: { username: "huseyin", password: "TestCoachPassword123!" },
    });
    expect(babaLogin?.user.username).toBe("huseyin");
    expect((babaLogin?.user as Record<string, unknown>).role).toBe("coach");

    const kizimLogin = await auth.api.signInUsername({
      body: { username: "melis", password: "TestStudentPassword123!" },
    });
    expect(kizimLogin?.user.username).toBe("melis");
    expect((kizimLogin?.user as Record<string, unknown>).role).toBe("student");

    const anneLogin = await auth.api.signInUsername({
      body: { username: "gulsah", password: "TestViewerPassword123!" },
    });
    expect(anneLogin?.user.username).toBe("gulsah");
    expect((anneLogin?.user as Record<string, unknown>).role).toBe("viewer");
  });

  it("rejects open sign-up attempts (disableSignUp: true)", async () => {
    await expect(
      auth.api.signUpEmail({
        body: {
          name: "Foreign User",
          email: "intruder@example.com",
          password: "IntruderPassword123!",
        },
      }),
    ).rejects.toThrow();
  });

  it("blocks viewer and student from updating settings or passwords, while allowing coach", async () => {
    await expect(
      updateAppSettings(
        { id: "family-user-anne", role: "viewer" },
        {
          studentDisplayName: "Elif",
          activePeriod: "GRADE_8_LGS",
          weeklyQuestionGoal: 400,
          targetLgsDate: "2028-06-04",
          showCountdownToStudent: false,
        },
      ),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      updateFamilyMemberPassword(
        { id: "family-user-kizim", role: "student" },
        {
          targetUsername: "gulsah",
          newPassword: "NewSecretPassword123!",
        },
      ),
    ).rejects.toThrow(ForbiddenError);

    // Coach updates settings cleanly
    const updated = await updateAppSettings(
      { id: "family-user-baba", role: "coach" },
      {
        studentDisplayName: "Elif",
        activePeriod: "GRADE_7",
        weeklyQuestionGoal: 280,
        targetLgsDate: "2028-06-04",
        showCountdownToStudent: false,
      },
    );
    expect(updated.weeklyQuestionGoal).toBe(280);
    expect(updated.activePeriod).toBe("GRADE_7");

    const fetched = await getAppSettings();
    expect(fetched.weeklyQuestionGoal).toBe(280);

    // Coach updates viewer password and viewer logs in with the new password
    await updateFamilyMemberPassword(
      { id: "family-user-baba", role: "coach" },
      {
        targetUsername: "gulsah",
        newPassword: "UpdatedAnnePassword2028!",
      },
    );

    const anneRelogin = await auth.api.signInUsername({
      body: { username: "gulsah", password: "UpdatedAnnePassword2028!" },
    });
    expect(anneRelogin?.user.username).toBe("gulsah");
  });
});
