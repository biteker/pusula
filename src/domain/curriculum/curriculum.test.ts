import { describe, expect, it } from "vitest";
import {
  calculateSubjectProgress,
  deriveMathTopicStatus,
  getSubjectLabelForPeriod,
  SUBJECT_CODES,
} from "./subjects";
import { DEFAULT_CURRICULUM_TOPICS } from "./default-topics";

describe("Curriculum Domain & 3-Stage Mathematics Mastery", () => {
  it("derives Mathematics topic status strictly from the 3 mastery flags (SPEC §6.2)", () => {
    expect(
      deriveMathTopicStatus({
        conceptLearned: false,
        basicSolved: false,
        newGenSolved: false,
      }),
    ).toBe("not_started");

    expect(
      deriveMathTopicStatus({
        conceptLearned: true,
        basicSolved: false,
        newGenSolved: false,
      }),
    ).toBe("in_progress");

    expect(
      deriveMathTopicStatus({
        conceptLearned: true,
        basicSolved: true,
        newGenSolved: false,
      }),
    ).toBe("in_progress");

    expect(
      deriveMathTopicStatus({
        conceptLearned: true,
        basicSolved: true,
        newGenSolved: true,
      }),
    ).toBe("mastered");
  });

  it("updates Mathematics branch progress immediately on every single mastery step toggle", () => {
    const t1 = {
      subjectCode: "MAT" as const,
      status: "not_started" as const,
      conceptLearned: false,
      basicSolved: false,
      newGenSolved: false,
      needsReview: false,
    };
    const t2 = { ...t1 };

    expect(calculateSubjectProgress("MAT", [t1, t2]).progressPercent).toBe(0);

    // Toggling just step 1 on 1 of 2 topics -> 1 / 6 = 17%
    const afterStep1 = calculateSubjectProgress("MAT", [
      { ...t1, conceptLearned: true },
      t2,
    ]);
    expect(afterStep1.progressPercent).toBe(17);
    expect(afterStep1.inProgressTopics).toBe(1);

    // Completing all 3 steps on topic 1 -> 3 / 6 = 50%
    const afterTopic1Mastered = calculateSubjectProgress("MAT", [
      { ...t1, conceptLearned: true, basicSolved: true, newGenSolved: true, needsReview: true },
      t2,
    ]);
    expect(afterTopic1Mastered.progressPercent).toBe(50);
    expect(afterTopic1Mastered.masteredTopics).toBe(1);
    expect(afterTopic1Mastered.needsReviewCount).toBe(1);
  });

  it("switches SOS_INK label between Sosyal Bilgiler (7th) and İnkılap Tarihi (8th)", () => {
    expect(getSubjectLabelForPeriod("SOS_INK", "GRADE_7")).toBe("Sosyal Bilgiler");
    expect(getSubjectLabelForPeriod("SOS_INK", "GRADE_8_LGS")).toBe(
      "T.C. İnkılap Tarihi ve Atatürkçülük",
    );
  });

  it("provides seeded default topics for all 6 subjects in both GRADE_7 and GRADE_8_LGS", () => {
    for (const period of ["GRADE_7", "GRADE_8_LGS"] as const) {
      for (const code of SUBJECT_CODES) {
        const count = DEFAULT_CURRICULUM_TOPICS.filter(
          (t) => t.period === period && t.subjectCode === code,
        ).length;
        expect(count, `${period} - ${code}`).toBeGreaterThan(0);
      }
    }
    const grade7Math = DEFAULT_CURRICULUM_TOPICS.filter(
      (t) => t.period === "GRADE_7" && t.subjectCode === "MAT",
    );
    expect(grade7Math.length).toBeGreaterThanOrEqual(20);
  });
});
