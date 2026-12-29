import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData } from "../scripts/seed";
import { listTopicsByPeriod } from "@/server/services/curriculum-service";
import {
  addExamMistake,
  createMockExam,
  getMathMistakeRadar,
  listMockExams,
  updateMockExam,
} from "@/server/services/exams-service";
import { listQuestionCards } from "@/server/services/questions-service";
import { GRADE7_75_TEMPLATE } from "@/domain/exams/net-engine";
import { ForbiddenError } from "@/domain/rbac/permissions";

describe("Phase 4 — 7th Grade / Full LGS / Branch Trials, Ownership Rules & Math Mistake Radar", () => {
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const anne = { id: "family-user-anne", role: "viewer" as const };

  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData();
  });

  it("enforces exam ownership (coach edits all, student edits only own, viewer read-only) and links mistakes to Question Box & Radar", async () => {
    // Viewer cannot create exams
    await expect(
      createMockExam(anne, {
        period: "GRADE_7",
        examFormat: "GRADE7_TRIAL",
        title: "Yetkisiz Deneme",
        examDate: "2027-01-12",
        scores: GRADE7_75_TEMPLATE.map((s) => ({ ...s })),
      }),
    ).rejects.toThrow(ForbiddenError);

    // Coach enters a 75-question 7th grade corporate trial
    const coachExam = await createMockExam(baba, {
      period: "GRADE_7",
      examFormat: "GRADE7_TRIAL",
      title: "Özdebir 7. Sınıf Türkiye Geneli-2",
      examDate: "2027-01-12",
      scores: GRADE7_75_TEMPLATE.map((s) =>
        s.subjectCode === "MAT"
          ? { ...s, correct: 12, wrong: 2 } // 12 - 0.67 = 11.33
          : { ...s, correct: s.maxQuestions - 1, wrong: 1 },
      ),
    });
    // MAT: 12D/2Y (1B), other 5 subjects (60q): 55D/5Y -> Total: 67D, 7Y -> 67 - 7/3 = 64.67
    expect(coachExam.totalNet).toBe(64.67);

    // Student cannot edit an exam entered by Coach
    await expect(
      updateMockExam(kizim, {
        examId: coachExam.id,
        period: "GRADE_7",
        examFormat: "GRADE7_TRIAL",
        title: "Değiştirilmiş Başlık",
        examDate: "2027-01-12",
        scores: GRADE7_75_TEMPLATE.map((s) => ({ ...s })),
      }),
    ).rejects.toThrow(ForbiddenError);

    // Student enters her own 15-question Math Branch Trial and CAN edit it
    const studentBranch = await createMockExam(kizim, {
      period: "GRADE_7",
      examFormat: "BRANCH_TRIAL",
      title: "Fenomen 7. Sınıf Matematik Branş-1",
      examDate: "2027-01-14",
      scores: [{ subjectCode: "MAT", maxQuestions: 15, correct: 13, wrong: 1 }],
    });
    expect(studentBranch.totalNet).toBe(12.67);

    const updatedStudentBranch = await updateMockExam(kizim, {
      examId: studentBranch.id,
      period: "GRADE_7",
      examFormat: "BRANCH_TRIAL",
      title: "Fenomen 7. Sınıf Matematik Branş-1 (Düzeltildi)",
      examDate: "2027-01-14",
      scores: [{ subjectCode: "MAT", maxQuestions: 15, correct: 14, wrong: 1 }],
    });
    expect(updatedStudentBranch.totalNet).toBe(13.67);

    // Tag mistake with topic + one-step photo link to Question Box / Mistake Notebook
    const mathTopics = await listTopicsByPeriod(baba, "GRADE_7", "MAT");
    const oranTopic = mathTopics.find((t) => t.title.includes("Oran ve Orantı"))!;

    const mistake = await addExamMistake(baba, {
      mockExamId: coachExam.id,
      subjectCode: "MAT",
      topicId: oranTopic.id,
      mistakeReason: "reasoning_new_gen",
      questionCount: 2,
      note: "Grafikteki ters orantı geçişi",
      questionImagePath:
        "questions/2027-01/11111111-2222-3333-4444-555555555555.webp",
    });
    expect(mistake.questionCardId).toBeTruthy();

    // Linked question card exists in Question Box with mockExamId populated
    const cards = await listQuestionCards(baba);
    const linkedCard = cards.find((c) => c.id === mistake.questionCardId);
    expect(linkedCard?.mockExamId).toBe(coachExam.id);

    // Math Mistake Radar reflects the tagged mistakes and viewer can read exams + radar
    const radarForAnne = await getMathMistakeRadar(anne);
    expect(radarForAnne.totalTaggedMistakes).toBeGreaterThanOrEqual(2);
    expect(
      radarForAnne.topTopics.some((t) => t.topicTitle.includes("Oran ve Orantı")),
    ).toBe(true);

    const examsForAnne = await listMockExams(anne);
    expect(examsForAnne.length).toBeGreaterThanOrEqual(2);
  });
});
