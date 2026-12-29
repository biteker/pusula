import { SUBJECT_CODES, type SubjectCode } from "@/domain/curriculum/subjects";

export const TASK_TYPES = [
  "question_practice",
  "topic_study",
  "reading_paragraph",
  "exam_review",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  question_practice: "Soru Çözümü",
  topic_study: "Konu Çalışması",
  reading_paragraph: "Paragraf & Okuma",
  exam_review: "Yanlış & Deneme Analizi",
};

export const TASK_STATUSES = ["pending", "done", "moved"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/**
 * Non-judgmental, positive status labels (PRD §4.3 — zero punitive "Missed/Failed" wording).
 */
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Planlandı",
  done: "Tamamlandı",
  moved: "Başka Güne Kaydırıldı",
};

export const SESSION_TYPES = ["math_lesson", "lgs_coaching"] as const;
export type SessionType = (typeof SESSION_TYPES)[number];

export const SESSION_TYPE_LABELS: Record<SessionType, string> = {
  math_lesson: "Baba–Kız Matematik Dersi",
  lgs_coaching: "Haftalık Koçluk & Planlama",
};

export interface TaskVolumeItem {
  subjectCode: SubjectCode;
  status: TaskStatus;
  targetQuestions: number | null;
  solvedQuestions: number | null;
}

export interface SubjectQuestionShare {
  subjectCode: SubjectCode;
  solvedQuestions: number;
  sharePercent: number;
}

export interface WeeklyQuestionStats {
  totalSolvedQuestions: number;
  totalTargetQuestions: number;
  weeklyGoal: number;
  goalProgressPercent: number;
  doneTasksCount: number;
  pendingTasksCount: number;
  movedTasksCount: number;
  bySubject: SubjectQuestionShare[];
}

export function computeWeeklyQuestionStats(
  tasks: readonly TaskVolumeItem[],
  weeklyGoal: number,
): WeeklyQuestionStats {
  let totalSolvedQuestions = 0;
  let totalTargetQuestions = 0;
  let doneTasksCount = 0;
  let pendingTasksCount = 0;
  let movedTasksCount = 0;

  const solvedBySubject: Record<SubjectCode, number> = {
    MAT: 0,
    FEN: 0,
    TUR: 0,
    SOS_INK: 0,
    DIN: 0,
    ING: 0,
  };

  for (const t of tasks) {
    if (t.status === "done") {
      doneTasksCount += 1;
    } else if (t.status === "pending") {
      pendingTasksCount += 1;
    } else if (t.status === "moved") {
      movedTasksCount += 1;
    }

    // Do not double-count target questions for tasks that were moved to another day
    if (t.status !== "moved" && t.targetQuestions && t.targetQuestions > 0) {
      totalTargetQuestions += t.targetQuestions;
    }

    if (t.solvedQuestions && t.solvedQuestions > 0) {
      totalSolvedQuestions += t.solvedQuestions;
      solvedBySubject[t.subjectCode] += t.solvedQuestions;
    }
  }

  const safeGoal = Math.max(1, weeklyGoal);
  const goalProgressPercent = Math.min(
    100,
    Math.round((totalSolvedQuestions / safeGoal) * 100),
  );

  const bySubject: SubjectQuestionShare[] = SUBJECT_CODES.map((code) => ({
    subjectCode: code,
    solvedQuestions: solvedBySubject[code],
    sharePercent:
      totalSolvedQuestions > 0
        ? Math.round((solvedBySubject[code] / totalSolvedQuestions) * 100)
        : 0,
  })).filter((item) => item.solvedQuestions > 0);

  return {
    totalSolvedQuestions,
    totalTargetQuestions,
    weeklyGoal,
    goalProgressPercent,
    doneTasksCount,
    pendingTasksCount,
    movedTasksCount,
    bySubject,
  };
}
