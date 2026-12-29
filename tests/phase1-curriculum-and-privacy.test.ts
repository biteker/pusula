import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData } from "../scripts/seed";
import {
  createTopic,
  listTopicsByPeriod,
  saveTopicCoachNote,
  setTopicNeedsReview,
  updateMathTopicMastery,
} from "@/server/services/curriculum-service";
import { ForbiddenError } from "@/domain/rbac/permissions";

describe("Phase 1 — 7th & 8th Grade Curriculum, 3-Stage Math Mastery & Coach Note Privacy", () => {
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const anne = { id: "family-user-anne", role: "viewer" as const };

  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData();
  });

  it("seeds both 7th Grade (Maarif Modeli) and 8th Grade LGS topics across all 6 subjects", async () => {
    const grade7 = await listTopicsByPeriod(baba, "GRADE_7");
    const grade8 = await listTopicsByPeriod(baba, "GRADE_8_LGS");

    expect(grade7.length).toBeGreaterThanOrEqual(45);
    expect(grade8.length).toBeGreaterThanOrEqual(35);

    const grade7Math = grade7.filter((t) => t.subjectCode === "MAT");
    expect(
      grade7Math.some((t) => t.title.includes("Rasyonel Sayılarla Dört İşlem")),
    ).toBe(true);
    expect(grade7Math.some((t) => t.title.includes("Oran ve Orantı"))).toBe(true);
  });

  it("updates 3-stage Math mastery and derives status automatically while blocking student & viewer edits", async () => {
    const mathTopics = await listTopicsByPeriod(baba, "GRADE_7", "MAT");
    const target = mathTopics[0];

    await expect(
      updateMathTopicMastery(kizim, {
        topicId: target.id,
        conceptLearned: true,
        basicSolved: false,
        newGenSolved: false,
      }),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      setTopicNeedsReview(anne, { topicId: target.id, needsReview: true }),
    ).rejects.toThrow(ForbiddenError);

    const step1 = await updateMathTopicMastery(baba, {
      topicId: target.id,
      conceptLearned: true,
      basicSolved: true,
      newGenSolved: false,
    });
    expect(step1.status).toBe("in_progress");

    const step3 = await updateMathTopicMastery(baba, {
      topicId: target.id,
      conceptLearned: true,
      basicSolved: true,
      newGenSolved: true,
    });
    expect(step3.status).toBe("mastered");
  });

  it("enforces SQL projection privacy: coach_note is completely omitted for student and viewer", async () => {
    const created = await createTopic(baba, {
      period: "GRADE_7",
      subjectCode: "MAT",
      themeTitle: "Sayılar ve Nicelikler",
      title: "Özel Test Konusu - Negatif Parantez",
    });

    await saveTopicCoachNote(baba, {
      topicId: created.id,
      coachNote: "İşaret dağıtırken eksi parantezine dikkat edelim (Yalnızca Baba görür)",
    });

    // Student & Viewer cannot write coach notes
    await expect(
      saveTopicCoachNote(kizim, { topicId: created.id, coachNote: "Deneme" }),
    ).rejects.toThrow(ForbiddenError);

    const coachView = await listTopicsByPeriod(baba, "GRADE_7", "MAT");
    const coachItem = coachView.find((t) => t.id === created.id);
    expect(coachItem).toBeDefined();
    expect("coachNote" in coachItem!).toBe(true);
    expect((coachItem as { coachNote: string | null }).coachNote).toContain(
      "Yalnızca Baba görür",
    );

    const studentView = await listTopicsByPeriod(kizim, "GRADE_7", "MAT");
    const studentItem = studentView.find((t) => t.id === created.id);
    expect(studentItem).toBeDefined();
    expect("coachNote" in studentItem!).toBe(false);
    expect(JSON.stringify(studentItem)).not.toContain("Yalnızca Baba görür");

    const viewerView = await listTopicsByPeriod(anne, "GRADE_7", "MAT");
    const viewerItem = viewerView.find((t) => t.id === created.id);
    expect(viewerItem).toBeDefined();
    expect("coachNote" in viewerItem!).toBe(false);
    expect(JSON.stringify(viewerItem)).not.toContain("Yalnızca Baba görür");
  });
});
