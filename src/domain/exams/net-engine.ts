import type { SubjectCode } from "@/domain/curriculum/subjects";

export const EXAM_FORMATS = [
  "GRADE7_TRIAL",
  "FULL_LGS",
  "BRANCH_TRIAL",
] as const;
export type ExamFormat = (typeof EXAM_FORMATS)[number];

export const EXAM_FORMAT_LABELS: Record<ExamFormat, string> = {
  GRADE7_TRIAL: "7. Sınıf Kurumsal Deneme",
  FULL_LGS: "Genel LGS Denemesi (90 Soru)",
  BRANCH_TRIAL: "Branş Denemesi",
};

export const MISTAKE_REASONS = [
  "concept_gap",
  "reasoning_new_gen",
  "careless_calculation",
  "misread_question",
  "time_pressure",
] as const;
export type MistakeReason = (typeof MISTAKE_REASONS)[number];

export const MISTAKE_REASON_LABELS: Record<MistakeReason, string> = {
  concept_gap: "Konu / Bilgi Eksiği",
  reasoning_new_gen: "Yeni Nesil / Muhakeme Yorumu",
  careless_calculation: "İşlem / Dikkat Hatası",
  misread_question: "Soru Kökünü Yanlış Okuma",
  time_pressure: "Süre Yetmedi",
};

export interface SubjectScoreInput {
  subjectCode: SubjectCode;
  maxQuestions: number;
  correct: number;
  wrong: number;
}

export interface ComputedSubjectScore extends SubjectScoreInput {
  blank: number;
  net: number;
}

export interface ComputedExamTotals {
  scores: ComputedSubjectScore[];
  totalQuestions: number;
  totalCorrect: number;
  totalWrong: number;
  totalBlank: number;
  totalNet: number;
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Official middle-school & LGS net formula (SPEC §6.1):
 *   Net = round2(correct - wrong / 3)
 */
export function computeSubjectScore(
  input: SubjectScoreInput,
): ComputedSubjectScore {
  const { subjectCode, maxQuestions, correct, wrong } = input;
  if (!Number.isInteger(maxQuestions) || maxQuestions <= 0 || maxQuestions > 200) {
    throw new Error(`${subjectCode}: Soru üst sınırı 1 ile 200 arasında olmalıdır.`);
  }
  if (!Number.isInteger(correct) || correct < 0) {
    throw new Error(`${subjectCode}: Doğru sayısı negatif olamaz.`);
  }
  if (!Number.isInteger(wrong) || wrong < 0) {
    throw new Error(`${subjectCode}: Yanlış sayısı negatif olamaz.`);
  }
  if (correct + wrong > maxQuestions) {
    throw new Error(
      `${subjectCode}: Doğru (${correct}) + Yanlış (${wrong}) toplamı soru sayısını (${maxQuestions}) aşamaz.`,
    );
  }

  const blank = maxQuestions - correct - wrong;
  const net = round2(correct - wrong / 3);
  return {
    subjectCode,
    maxQuestions,
    correct,
    wrong,
    blank,
    net,
  };
}

export function computeExamTotals(
  examFormat: ExamFormat,
  rawScores: readonly SubjectScoreInput[],
): ComputedExamTotals {
  if (rawScores.length === 0) {
    throw new Error("En az bir ders sonucu girilmelidir.");
  }

  const seenSubjects = new Set<SubjectCode>();
  for (const s of rawScores) {
    if (seenSubjects.has(s.subjectCode)) {
      throw new Error(`Aynı ders birden fazla kez girilemez: ${s.subjectCode}`);
    }
    seenSubjects.add(s.subjectCode);
  }

  if (examFormat === "BRANCH_TRIAL" && rawScores.length !== 1) {
    throw new Error("Branş denemesinde yalnızca tek bir ders yer almalıdır.");
  }

  if (examFormat === "FULL_LGS") {
    const expected: Record<SubjectCode, number> = {
      TUR: 20,
      SOS_INK: 10,
      DIN: 10,
      ING: 10,
      MAT: 20,
      FEN: 20,
    };
    if (rawScores.length !== 6) {
      throw new Error("Standart Genel LGS denemesi 6 branşın tamamını içermelidir.");
    }
    for (const s of rawScores) {
      if (s.maxQuestions !== expected[s.subjectCode]) {
        throw new Error(
          `Standart LGS şablonunda ${s.subjectCode} soru sayısı ${expected[s.subjectCode]} olmalıdır.`,
        );
      }
    }
  }

  const scores = rawScores.map(computeSubjectScore);
  const totalQuestions = scores.reduce((acc, s) => acc + s.maxQuestions, 0);
  const totalCorrect = scores.reduce((acc, s) => acc + s.correct, 0);
  const totalWrong = scores.reduce((acc, s) => acc + s.wrong, 0);
  const totalBlank = scores.reduce((acc, s) => acc + s.blank, 0);
  const totalNet = round2(totalCorrect - totalWrong / 3);

  return {
    scores,
    totalQuestions,
    totalCorrect,
    totalWrong,
    totalBlank,
    totalNet,
  };
}

export const LGS_90_TEMPLATE: readonly SubjectScoreInput[] = [
  { subjectCode: "TUR", maxQuestions: 20, correct: 0, wrong: 0 },
  { subjectCode: "SOS_INK", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "DIN", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "ING", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "MAT", maxQuestions: 20, correct: 0, wrong: 0 },
  { subjectCode: "FEN", maxQuestions: 20, correct: 0, wrong: 0 },
];

export const GRADE7_75_TEMPLATE: readonly SubjectScoreInput[] = [
  { subjectCode: "TUR", maxQuestions: 15, correct: 0, wrong: 0 },
  { subjectCode: "SOS_INK", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "DIN", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "ING", maxQuestions: 10, correct: 0, wrong: 0 },
  { subjectCode: "MAT", maxQuestions: 15, correct: 0, wrong: 0 },
  { subjectCode: "FEN", maxQuestions: 15, correct: 0, wrong: 0 },
];

export function buildBranchTemplate(
  subjectCode: SubjectCode = "MAT",
  maxQuestions = 20,
): SubjectScoreInput[] {
  return [{ subjectCode, maxQuestions, correct: 0, wrong: 0 }];
}

export interface MistakeRecordForRadar {
  subjectCode: SubjectCode;
  topicId: string | null;
  topicTitle: string | null;
  mistakeReason: MistakeReason;
  questionCount: number;
}

export interface RadarReasonShare {
  reason: MistakeReason;
  label: string;
  questionCount: number;
  sharePercent: number;
}

export interface RadarTopicHotspot {
  topicKey: string;
  topicTitle: string;
  questionCount: number;
}

export interface MistakeRadarSummary {
  totalTaggedMistakes: number;
  byReason: RadarReasonShare[];
  topTopics: RadarTopicHotspot[];
}

export function buildMistakeRadarSummary(
  records: readonly MistakeRecordForRadar[],
  filterSubject?: SubjectCode,
): MistakeRadarSummary {
  const filtered = filterSubject
    ? records.filter((r) => r.subjectCode === filterSubject)
    : records;

  let totalTaggedMistakes = 0;
  const reasonMap: Record<MistakeReason, number> = {
    concept_gap: 0,
    reasoning_new_gen: 0,
    careless_calculation: 0,
    misread_question: 0,
    time_pressure: 0,
  };
  const topicCounts = new Map<string, { title: string; count: number }>();

  for (const r of filtered) {
    const qty = Math.max(1, r.questionCount);
    totalTaggedMistakes += qty;
    reasonMap[r.mistakeReason] += qty;

    if (r.topicTitle) {
      const key = r.topicId ?? r.topicTitle;
      const prev = topicCounts.get(key);
      topicCounts.set(key, {
        title: r.topicTitle,
        count: (prev?.count ?? 0) + qty,
      });
    }
  }

  const byReason: RadarReasonShare[] = MISTAKE_REASONS.map((reason) => ({
    reason,
    label: MISTAKE_REASON_LABELS[reason],
    questionCount: reasonMap[reason],
    sharePercent:
      totalTaggedMistakes > 0
        ? Math.round((reasonMap[reason] / totalTaggedMistakes) * 100)
        : 0,
  }))
    .filter((item) => item.questionCount > 0)
    .sort((a, b) => b.questionCount - a.questionCount);

  const topTopics: RadarTopicHotspot[] = Array.from(topicCounts.entries())
    .map(([topicKey, val]) => ({
      topicKey,
      topicTitle: val.title,
      questionCount: val.count,
    }))
    .sort((a, b) => b.questionCount - a.questionCount)
    .slice(0, 5);

  return {
    totalTaggedMistakes,
    byReason,
    topTopics,
  };
}
