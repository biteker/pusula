import { describe, expect, it } from "vitest";
import {
  computeNextReviewDate,
  deriveSolvedTransition,
  deriveStudentRetryOutcome,
  isQuestionDueForRetry,
} from "./lifecycle";

describe("Question Box & Mistake Notebook Lifecycle", () => {
  it("computes 7 / 14 / 30 day review dates accurately", () => {
    expect(computeNextReviewDate("2026-12-29", 7)).toBe("2027-01-05");
    expect(computeNextReviewDate("2026-12-29", 14)).toBe("2027-01-12");
    expect(computeNextReviewDate("2026-12-29", 30)).toBe("2027-01-28");
  });

  it("detects when a retry_scheduled question card is due on or before today in Istanbul", () => {
    const card = {
      status: "retry_scheduled" as const,
      nextReviewDate: "2027-01-05",
    };
    expect(isQuestionDueForRetry(card, "2027-01-04")).toBe(false);
    expect(isQuestionDueForRetry(card, "2027-01-05")).toBe(true);
    expect(isQuestionDueForRetry(card, "2027-01-09")).toBe(true);
    expect(
      isQuestionDueForRetry({ status: "mastered", nextReviewDate: "2027-01-05" }, "2027-01-05"),
    ).toBe(false);
  });

  it("transitions solved questions either to 'solved' or directly to 'retry_scheduled'", () => {
    expect(
      deriveSolvedTransition({ todayIso: "2026-12-29", retryAfterDays: null }),
    ).toEqual({
      status: "solved",
      nextReviewDate: null,
    });

    expect(
      deriveSolvedTransition({ todayIso: "2026-12-29", retryAfterDays: 14 }),
    ).toEqual({
      status: "retry_scheduled",
      nextReviewDate: "2027-01-12",
    });
  });

  it("handles student solo retry success (mastered) and re-queueing back to ask_dad", () => {
    expect(
      deriveStudentRetryOutcome({ currentRetryCount: 0, succeededAlone: true }),
    ).toEqual({
      status: "mastered",
      nextReviewDate: null,
      retryCount: 1,
    });

    expect(
      deriveStudentRetryOutcome({ currentRetryCount: 1, succeededAlone: false }),
    ).toEqual({
      status: "ask_dad",
      nextReviewDate: null,
      retryCount: 2,
    });
  });
});
