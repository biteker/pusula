import type { StudyPeriod } from "@/domain/validation/settings";

export const SUBJECT_CODES = ["MAT", "FEN", "TUR", "SOS_INK", "DIN", "ING"] as const;
export type SubjectCode = (typeof SUBJECT_CODES)[number];

export const TOPIC_STATUSES = ["not_started", "in_progress", "mastered"] as const;
export type TopicStatus = (typeof TOPIC_STATUSES)[number];

export const TOPIC_STATUS_LABELS: Record<TopicStatus, string> = {
  not_started: "Başlanmadı",
  in_progress: "Çalışılıyor",
  mastered: "Tamamlandı",
};

export interface SubjectDefinition {
  code: SubjectCode;
  shortLabel: string;
  grade7Label: string;
  grade8Label: string;
  isPrimaryMath?: boolean;
}

export const SUBJECT_DEFINITIONS: Record<SubjectCode, SubjectDefinition> = {
  MAT: {
    code: "MAT",
    shortLabel: "Matematik",
    grade7Label: "Matematik",
    grade8Label: "Matematik",
    isPrimaryMath: true,
  },
  FEN: {
    code: "FEN",
    shortLabel: "Fen",
    grade7Label: "Fen Bilimleri",
    grade8Label: "Fen Bilimleri",
  },
  TUR: {
    code: "TUR",
    shortLabel: "Türkçe",
    grade7Label: "Türkçe",
    grade8Label: "Türkçe",
  },
  SOS_INK: {
    code: "SOS_INK",
    shortLabel: "Sosyal / İnkılap",
    grade7Label: "Sosyal Bilgiler",
    grade8Label: "T.C. İnkılap Tarihi ve Atatürkçülük",
  },
  DIN: {
    code: "DIN",
    shortLabel: "Din Kültürü",
    grade7Label: "Din Kültürü ve Ahlak Bilgisi",
    grade8Label: "Din Kültürü ve Ahlak Bilgisi",
  },
  ING: {
    code: "ING",
    shortLabel: "İngilizce",
    grade7Label: "İngilizce",
    grade8Label: "İngilizce",
  },
};

export function getSubjectLabelForPeriod(
  code: SubjectCode,
  period: StudyPeriod,
): string {
  const def = SUBJECT_DEFINITIONS[code];
  if (period === "GRADE_8_LGS") {
    return def.grade8Label;
  }
  return def.grade7Label;
}

export interface MathMasteryFlags {
  conceptLearned: boolean;
  basicSolved: boolean;
  newGenSolved: boolean;
}

/**
 * SPEC.md §6.2 — Automatic status derivation for 3-stage Mathematics mastery:
 *  - All 3 false -> 'not_started'
 *  - All 3 true  -> 'mastered'
 *  - Otherwise   -> 'in_progress'
 */
export function deriveMathTopicStatus(flags: MathMasteryFlags): TopicStatus {
  const { conceptLearned, basicSolved, newGenSolved } = flags;
  if (!conceptLearned && !basicSolved && !newGenSolved) {
    return "not_started";
  }
  if (conceptLearned && basicSolved && newGenSolved) {
    return "mastered";
  }
  return "in_progress";
}

export interface TopicProgressItem {
  subjectCode: SubjectCode;
  status: TopicStatus;
  conceptLearned: boolean;
  basicSolved: boolean;
  newGenSolved: boolean;
  needsReview: boolean;
}

export interface SubjectProgressSummary {
  subjectCode: SubjectCode;
  totalTopics: number;
  masteredTopics: number;
  inProgressTopics: number;
  notStartedTopics: number;
  needsReviewCount: number;
  /** 0..100 integer reflecting step-sensitive completion */
  progressPercent: number;
}

/**
 * Calculates branch progress percentage.
 * For MAT, each of the 3 mastery steps contributes 1/3 of a topic so progress bars
 * respond immediately when any single step (Konu / Klasik / Yeni Nesil) is toggled.
 * For other subjects, mastered = 1.0, in_progress = 0.5, not_started = 0.
 */
export function calculateSubjectProgress(
  subjectCode: SubjectCode,
  items: readonly TopicProgressItem[],
): SubjectProgressSummary {
  const filtered = items.filter((t) => t.subjectCode === subjectCode);
  const totalTopics = filtered.length;
  if (totalTopics === 0) {
    return {
      subjectCode,
      totalTopics: 0,
      masteredTopics: 0,
      inProgressTopics: 0,
      notStartedTopics: 0,
      needsReviewCount: 0,
      progressPercent: 0,
    };
  }

  let masteredTopics = 0;
  let inProgressTopics = 0;
  let notStartedTopics = 0;
  let needsReviewCount = 0;
  let earnedUnits = 0;
  const maxUnits = subjectCode === "MAT" ? totalTopics * 3 : totalTopics * 2;

  for (const t of filtered) {
    const effectiveStatus =
      subjectCode === "MAT"
        ? deriveMathTopicStatus(t)
        : t.status;

    if (effectiveStatus === "mastered") masteredTopics += 1;
    else if (effectiveStatus === "in_progress") inProgressTopics += 1;
    else notStartedTopics += 1;

    if (t.needsReview) needsReviewCount += 1;

    if (subjectCode === "MAT") {
      if (t.conceptLearned) earnedUnits += 1;
      if (t.basicSolved) earnedUnits += 1;
      if (t.newGenSolved) earnedUnits += 1;
    } else {
      if (t.status === "mastered") earnedUnits += 2;
      else if (t.status === "in_progress") earnedUnits += 1;
    }
  }

  const progressPercent = Math.round((earnedUnits / maxUnits) * 100);

  return {
    subjectCode,
    totalTopics,
    masteredTopics,
    inProgressTopics,
    notStartedTopics,
    needsReviewCount,
    progressPercent,
  };
}
