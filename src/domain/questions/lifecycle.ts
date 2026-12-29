import { addDaysIso } from "@/domain/time/istanbul";

export const QUESTION_CARD_STATUSES = [
  "ask_dad",
  "solved",
  "retry_scheduled",
  "mastered",
] as const;
export type QuestionCardStatus = (typeof QUESTION_CARD_STATUSES)[number];

export const QUESTION_STATUS_LABELS: Record<QuestionCardStatus, string> = {
  ask_dad: "Babama Soracağım",
  solved: "Birlikte Çözdük",
  retry_scheduled: "Yanlış Defteri (Tekrar)",
  mastered: "Tek Başına Çözdü!",
};

export const RETRY_INTERVAL_OPTIONS = [7, 14, 30] as const;
export type RetryIntervalDays = (typeof RETRY_INTERVAL_OPTIONS)[number];

export function computeNextReviewDate(
  todayIso: string,
  intervalDays: number,
): string {
  if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 180) {
    throw new Error("Tekrar süresi 1 ile 180 gün arasında olmalıdır.");
  }
  return addDaysIso(todayIso, intervalDays);
}

export function isQuestionDueForRetry(
  card: { status: QuestionCardStatus; nextReviewDate: string | null },
  todayIso: string,
): boolean {
  return (
    card.status === "retry_scheduled" &&
    card.nextReviewDate !== null &&
    card.nextReviewDate <= todayIso
  );
}

export function deriveSolvedTransition(options: {
  todayIso: string;
  retryAfterDays: number | null;
}): {
  status: "solved" | "retry_scheduled";
  nextReviewDate: string | null;
} {
  if (options.retryAfterDays && options.retryAfterDays > 0) {
    return {
      status: "retry_scheduled",
      nextReviewDate: computeNextReviewDate(
        options.todayIso,
        options.retryAfterDays,
      ),
    };
  }
  return {
    status: "solved",
    nextReviewDate: null,
  };
}

export function deriveStudentRetryOutcome(options: {
  currentRetryCount: number;
  succeededAlone: boolean;
}): {
  status: "mastered" | "ask_dad";
  nextReviewDate: null;
  retryCount: number;
} {
  return {
    status: options.succeededAlone ? "mastered" : "ask_dad",
    nextReviewDate: null,
    retryCount: options.currentRetryCount + 1,
  };
}
