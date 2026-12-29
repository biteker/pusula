import { describe, expect, it } from "vitest";
import { computeWeeklyQuestionStats, TASK_STATUS_LABELS } from "./weekly-stats";

describe("Weekly Plan & Question Volume Stats", () => {
  it("uses strictly non-judgmental status labels without punitive language", () => {
    expect(TASK_STATUS_LABELS.pending).toBe("Planlandı");
    expect(TASK_STATUS_LABELS.done).toBe("Tamamlandı");
    expect(TASK_STATUS_LABELS.moved).toBe("Başka Güne Kaydırıldı");
  });

  it("aggregates solved questions, goal percentage, and subject distribution without double-counting moved targets", () => {
    const stats = computeWeeklyQuestionStats(
      [
        {
          subjectCode: "MAT",
          status: "done",
          targetQuestions: 40,
          solvedQuestions: 45,
        },
        {
          subjectCode: "TUR",
          status: "done",
          targetQuestions: 20,
          solvedQuestions: 20,
        },
        {
          subjectCode: "FEN",
          status: "moved",
          targetQuestions: 30,
          solvedQuestions: null,
        },
        {
          subjectCode: "FEN",
          status: "pending",
          targetQuestions: 30,
          solvedQuestions: null,
        },
      ],
      260,
    );

    expect(stats.totalSolvedQuestions).toBe(65);
    expect(stats.totalTargetQuestions).toBe(90); // 40 + 20 + 30 (moved task excluded from target sum)
    expect(stats.goalProgressPercent).toBe(25); // 65 / 260
    expect(stats.doneTasksCount).toBe(2);
    expect(stats.pendingTasksCount).toBe(1);
    expect(stats.movedTasksCount).toBe(1);
    expect(stats.bySubject).toHaveLength(2);
    expect(stats.bySubject[0]).toEqual({
      subjectCode: "MAT",
      solvedQuestions: 45,
      sharePercent: 69,
    });
  });
});
