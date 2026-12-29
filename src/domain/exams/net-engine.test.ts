import { describe, expect, it } from "vitest";
import {
  buildBranchTemplate,
  buildMistakeRadarSummary,
  computeExamTotals,
  computeSubjectScore,
  GRADE7_75_TEMPLATE,
  LGS_90_TEMPLATE,
} from "./net-engine";

describe("Exam Net Engine (D - Y/3) & Math Mistake Radar", () => {
  it("calculates D - Y/3 net rounded to 2 decimals and rejects overflow counts", () => {
    const score = computeSubjectScore({
      subjectCode: "MAT",
      maxQuestions: 20,
      correct: 16,
      wrong: 2,
    });
    expect(score.blank).toBe(2);
    expect(score.net).toBe(15.33);

    expect(() =>
      computeSubjectScore({
        subjectCode: "MAT",
        maxQuestions: 20,
        correct: 18,
        wrong: 4,
      }),
    ).toThrow();
  });

  it("validates FULL_LGS (90q), GRADE7_TRIAL (75q/custom), and BRANCH_TRIAL templates", () => {
    const lgsScores = LGS_90_TEMPLATE.map((s) =>
      s.subjectCode === "MAT"
        ? { ...s, correct: 17, wrong: 2 }
        : { ...s, correct: s.maxQuestions - 1, wrong: 1 },
    );
    const fullTotals = computeExamTotals("FULL_LGS", lgsScores);
    expect(fullTotals.totalQuestions).toBe(90);
    expect(fullTotals.totalCorrect).toBe(82);
    expect(fullTotals.totalWrong).toBe(7);
    expect(fullTotals.totalBlank).toBe(1);
    expect(fullTotals.totalNet).toBe(79.67);

    // FULL_LGS rejects modified maxQuestions
    expect(() =>
      computeExamTotals(
        "FULL_LGS",
        GRADE7_75_TEMPLATE.map((s) => ({ ...s })),
      ),
    ).toThrow();

    // GRADE7_TRIAL accepts 75-question template
    const g7Totals = computeExamTotals("GRADE7_TRIAL", GRADE7_75_TEMPLATE);
    expect(g7Totals.totalQuestions).toBe(75);

    // BRANCH_TRIAL accepts single subject and rejects multi-subject
    const branch = computeExamTotals(
      "BRANCH_TRIAL",
      buildBranchTemplate("MAT", 15).map((s) => ({ ...s, correct: 13, wrong: 1 })),
    );
    expect(branch.totalQuestions).toBe(15);
    expect(branch.totalNet).toBe(12.67);

    expect(() => computeExamTotals("BRANCH_TRIAL", GRADE7_75_TEMPLATE)).toThrow();
  });

  it("aggregates Math Mistake Radar by mistake reason and top net-losing topics", () => {
    const radar = buildMistakeRadarSummary(
      [
        {
          subjectCode: "MAT",
          topicId: "t-oran",
          topicTitle: "Oran ve Orantı",
          mistakeReason: "reasoning_new_gen",
          questionCount: 3,
        },
        {
          subjectCode: "MAT",
          topicId: "t-rasyonel",
          topicTitle: "Rasyonel Sayılarla Çok Adımlı İşlemler",
          mistakeReason: "careless_calculation",
          questionCount: 2,
        },
        {
          subjectCode: "MAT",
          topicId: "t-oran",
          topicTitle: "Oran ve Orantı",
          mistakeReason: "misread_question",
          questionCount: 1,
        },
        {
          subjectCode: "FEN",
          topicId: "t-ayna",
          topicTitle: "Aynalar",
          mistakeReason: "concept_gap",
          questionCount: 4,
        },
      ],
      "MAT",
    );

    expect(radar.totalTaggedMistakes).toBe(6);
    expect(radar.byReason[0].reason).toBe("reasoning_new_gen");
    expect(radar.byReason[0].sharePercent).toBe(50);
    expect(radar.topTopics[0]).toEqual({
      topicKey: "t-oran",
      topicTitle: "Oran ve Orantı",
      questionCount: 4,
    });
  });
});
