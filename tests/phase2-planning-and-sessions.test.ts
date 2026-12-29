import "dotenv/config";
import { beforeAll, describe, expect, it } from "vitest";
import { runMigrations } from "../scripts/migrate";
import { seedCoreFamilyData } from "../scripts/seed";
import {
  completeStudyTask,
  createResource,
  createStudyTask,
  listStudyTasksInRange,
  moveStudyTaskToDate,
} from "@/server/services/planning-service";
import {
  createCoachingSession,
  listCoachingSessions,
} from "@/server/services/coaching-service";
import { ForbiddenError } from "@/domain/rbac/permissions";

describe("Phase 2 — Weekly Study Plan, Bookshelf, Question Counter & Coaching Sessions Privacy", () => {
  const baba = { id: "family-user-baba", role: "coach" as const };
  const kizim = { id: "family-user-kizim", role: "student" as const };
  const anne = { id: "family-user-anne", role: "viewer" as const };

  beforeAll(async () => {
    const testUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    await runMigrations(testUrl);
    await seedCoreFamilyData();
  });

  it("lets coach create resources and tasks, student complete or move tasks, and keeps viewer strictly read-only", async () => {
    const book = await createResource(baba, {
      period: "GRADE_7",
      subjectCode: "MAT",
      title: "7. Sınıf Fenomen Matematik Soru Bankası",
      publisher: "Fenomen",
    });

    await expect(
      createResource(kizim, {
        period: "GRADE_7",
        subjectCode: "MAT",
        title: "Yetkisiz Kitap",
      }),
    ).rejects.toThrow(ForbiddenError);

    const task1 = await createStudyTask(baba, {
      scheduledDate: "2027-01-04",
      taskType: "question_practice",
      subjectCode: "MAT",
      resourceId: book.id,
      title: "Oran-Orantı Test 1 ve 2",
      targetQuestions: 30,
    });

    // Viewer cannot complete or move tasks
    await expect(
      completeStudyTask(anne, {
        taskId: task1.id,
        solvedQuestions: 30,
      }),
    ).rejects.toThrow(ForbiddenError);

    // Student completes task1 with solved/correct/wrong counts
    await completeStudyTask(kizim, {
      taskId: task1.id,
      solvedQuestions: 32,
      correctCount: 29,
      wrongCount: 2,
    });

    // Coach schedules task2 on Jan 5, student moves it non-judgmentally to Jan 6
    const task2 = await createStudyTask(baba, {
      scheduledDate: "2027-01-05",
      taskType: "reading_paragraph",
      subjectCode: "TUR",
      title: "20 Paragraf Sorusu",
      targetQuestions: 20,
    });

    const moved = await moveStudyTaskToDate(kizim, {
      taskId: task2.id,
      newScheduledDate: "2027-01-06",
    });
    expect(moved.newPendingTaskId).toBeTruthy();

    // Viewer can read the entire weekly plan
    const anneWeekView = await listStudyTasksInRange(
      anne,
      "2027-01-04",
      "2027-01-10",
    );
    const doneItem = anneWeekView.find((t) => t.id === task1.id);
    const movedItem = anneWeekView.find((t) => t.id === task2.id);
    const rescheduledItem = anneWeekView.find(
      (t) => t.id === moved.newPendingTaskId,
    );

    expect(doneItem?.status).toBe("done");
    expect(doneItem?.solvedQuestions).toBe(32);
    expect(movedItem?.status).toBe("moved");
    expect(rescheduledItem?.status).toBe("pending");
    expect(rescheduledItem?.scheduledDate).toBe("2027-01-06");
  });

  it("isolates coaching_sessions.coach_private_note at the SQL projection level from student and viewer", async () => {
    const created = await createCoachingSession(baba, {
      sessionDate: "2027-01-04",
      durationMinutes: 50,
      sessionType: "math_lesson",
      subjectCode: "MAT",
      title: "Doğrusal İlişkiler ve Denklem Kurma",
      sharedSummary: "Bugün denklem kurma adımlarını çok güzel oturttuk.",
      nextStepNote: "Haftaya yeni nesil grafik soruları çözeceğiz.",
      coachPrivateNote:
        "GİZLİ KOÇ NOTU: Eşitliğin karşı tarafına atarken işaret kontrolünü tekrarlat.",
    });

    await expect(
      createCoachingSession(kizim, {
        sessionDate: "2027-01-04",
        sessionType: "math_lesson",
        subjectCode: "MAT",
        title: "Yetkisiz",
      }),
    ).rejects.toThrow(ForbiddenError);

    const babaSessions = await listCoachingSessions(baba);
    const babaEntry = babaSessions.find((s) => s.id === created.id);
    expect(babaEntry).toBeDefined();
    expect("coachPrivateNote" in babaEntry!).toBe(true);
    expect(JSON.stringify(babaEntry)).toContain("GİZLİ KOÇ NOTU");

    const kizimSessions = await listCoachingSessions(kizim);
    const kizimEntry = kizimSessions.find((s) => s.id === created.id);
    expect(kizimEntry).toBeDefined();
    expect(kizimEntry?.sharedSummary).toContain("denklem kurma");
    expect("coachPrivateNote" in kizimEntry!).toBe(false);
    expect(JSON.stringify(kizimEntry)).not.toContain("GİZLİ KOÇ NOTU");

    const anneSessions = await listCoachingSessions(anne);
    const anneEntry = anneSessions.find((s) => s.id === created.id);
    expect(anneEntry).toBeDefined();
    expect(anneEntry?.nextStepNote).toContain("grafik soruları");
    expect("coachPrivateNote" in anneEntry!).toBe(false);
    expect(JSON.stringify(anneEntry)).not.toContain("GİZLİ KOÇ NOTU");
  });
});
