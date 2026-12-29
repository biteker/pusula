import "dotenv/config";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData, seedDemoShowcaseData } from "../scripts/seed";
import { getDashboardData } from "@/server/services/dashboard-service";

describe("Phase 5 — Role-Based Family Cockpits, Demo Seed & End-to-End Privacy Isolation", () => {
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const anne = { id: "family-user-anne", role: "viewer" as const };
  let tempUploadDir: string;

  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData();
    tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), "pusula-demo-test-"));
    await seedDemoShowcaseData({ uploadRootDir: tempUploadDir });
  });

  afterAll(async () => {
    await fs.rm(tempUploadDir, { recursive: true, force: true });
  });

  it("delivers complete cockpit datasets for Baba, Kızım, and Anne with strict zero coach-note leakage", async () => {
    const [babaDash, kizimDash, anneDash] = await Promise.all([
      getDashboardData(baba),
      getDashboardData(kizim),
      getDashboardData(anne),
    ]);

    // All 6 subject progress summaries are populated
    expect(babaDash.subjectProgress).toHaveLength(6);
    expect(kizimDash.subjectProgress).toHaveLength(6);
    expect(anneDash.subjectProgress).toHaveLength(6);

    // Questions, sessions, tasks, and exams exist for family workflow
    expect(babaDash.askDadQuestions.length).toBeGreaterThanOrEqual(1);
    expect(babaDash.recentSessions.length).toBeGreaterThanOrEqual(1);
    expect(babaDash.recentExams.length).toBeGreaterThanOrEqual(1);

    // Strict serialization audit: student & viewer dashboard payloads NEVER contain coachNote or coachPrivateNote keys
    const kizimJson = JSON.stringify(kizimDash);
    const anneJson = JSON.stringify(anneDash);

    expect(kizimJson).not.toContain('"coachNote"');
    expect(kizimJson).not.toContain('"coachPrivateNote"');
    expect(kizimJson).not.toContain("GİZLİ KOÇ NOTU");
    expect(kizimJson).not.toContain("ÖZEL NOT:");

    expect(anneJson).not.toContain('"coachNote"');
    expect(anneJson).not.toContain('"coachPrivateNote"');
    expect(anneJson).not.toContain("GİZLİ KOÇ NOTU");
    expect(anneJson).not.toContain("ÖZEL NOT:");
  });
});
