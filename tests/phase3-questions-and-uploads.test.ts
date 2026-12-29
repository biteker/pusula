import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData } from "../scripts/seed";
import { saveUploadedQuestionImage } from "@/server/storage";
import {
  createQuestionCard,
  listQuestionCards,
  recordCoachSolutionAndSchedule,
  recordStudentRetryAttempt,
} from "@/server/services/questions-service";
import { isQuestionDueForRetry } from "@/domain/questions/lifecycle";
import { ForbiddenError } from "@/domain/rbac/permissions";

const SAMPLE_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x14, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56,
  0x50, 0x38, 0x20,
]);

describe("Phase 3 — Photo Question Box ('Babama Soracağım') & Spaced-Review Mistake Notebook", () => {
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const anne = { id: "family-user-anne", role: "viewer" as const };
  let tempUploadDir: string;

  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData();
    tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), "pusula-q-test-"));
  });

  afterAll(async () => {
    await fs.rm(tempUploadDir, { recursive: true, force: true });
  });

  it("runs full lifecycle: student uploads ask_dad -> coach solves & schedules 7-day retry -> due retry -> student masters alone", async () => {
    const savedImg = await saveUploadedQuestionImage(kizim, SAMPLE_WEBP, {
      uploadRootDir: tempUploadDir,
      now: new Date("2027-01-10T10:00:00Z"),
    });

    // Viewer cannot create question cards
    await expect(
      createQuestionCard(anne, {
        subjectCode: "MAT",
        questionImagePath: savedImg.relativePath,
      }),
    ).rejects.toThrow(ForbiddenError);

    // Student adds question to "Babama Soracağım"
    const created = await createQuestionCard(kizim, {
      subjectCode: "MAT",
      sourceLabel: "Fenomen 7. Sınıf s.92 Soru 5",
      studentNote: "Ters orantı sabitini kuramadım",
      questionImagePath: savedImg.relativePath,
    });

    // Student cannot mark coach solution
    await expect(
      recordCoachSolutionAndSchedule(kizim, {
        questionCardId: created.id,
        solutionNote: "Yetkisiz",
        retryAfterDays: 7,
      }),
    ).rejects.toThrow(ForbiddenError);

    // Coach solves together with daughter and schedules 7-day Mistake Notebook retry
    const scheduled = await recordCoachSolutionAndSchedule(
      baba,
      {
        questionCardId: created.id,
        solutionNote: "İşçi sayısı arttıkça süre azalır: x * y = k sabitini yaz.",
        retryAfterDays: 7,
      },
      { todayIso: "2027-01-10" },
    );
    expect(scheduled.status).toBe("retry_scheduled");
    expect(scheduled.nextReviewDate).toBe("2027-01-17");

    // Not due yet on Jan 16, due on Jan 17
    expect(isQuestionDueForRetry(scheduled, "2027-01-16")).toBe(false);
    expect(isQuestionDueForRetry(scheduled, "2027-01-17")).toBe(true);

    // Viewer cannot record retry attempt
    await expect(
      recordStudentRetryAttempt(anne, {
        questionCardId: created.id,
        succeededAlone: true,
      }),
    ).rejects.toThrow(ForbiddenError);

    // Student solves it alone on retry day -> mastered!
    const mastered = await recordStudentRetryAttempt(kizim, {
      questionCardId: created.id,
      succeededAlone: true,
    });
    expect(mastered.status).toBe("mastered");
    expect(mastered.retryCount).toBe(1);

    // Viewer can read the question cards archive
    const anneCards = await listQuestionCards(anne);
    const cardInList = anneCards.find((c) => c.id === created.id);
    expect(cardInList?.status).toBe("mastered");
    expect(cardInList?.solutionNote).toContain("x * y = k");
  });
});
