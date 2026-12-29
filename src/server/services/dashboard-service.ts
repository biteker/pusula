import { type AppDatabase, db } from "@/db";
import type { UserRole } from "@/domain/rbac/permissions";
import {
  calculateSubjectProgress,
  SUBJECT_CODES,
  type SubjectProgressSummary,
} from "@/domain/curriculum/subjects";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import type { MistakeRadarSummary } from "@/domain/exams/net-engine";
import {
  computeWeeklyQuestionStats,
  type WeeklyQuestionStats,
} from "@/domain/planning/weekly-stats";
import { isQuestionDueForRetry } from "@/domain/questions/lifecycle";
import {
  getIstanbulDateString,
  getIstanbulWeekRange,
  type WeekRange,
} from "@/domain/time/istanbul";
import {
  getAppSettings,
  type AppSettingsDTO,
} from "@/server/services/settings-service";
import {
  listTopicsByPeriod,
  type TopicViewDTO,
} from "@/server/services/curriculum-service";
import {
  listStudyTasksInRange,
  type StudyTaskDTO,
} from "@/server/services/planning-service";
import {
  listCoachingSessions,
  type CoachingSessionViewDTO,
} from "@/server/services/coaching-service";
import {
  listQuestionCards,
  type QuestionCardDTO,
} from "@/server/services/questions-service";
import {
  getMathMistakeRadar,
  listMockExams,
  type MockExamDTO,
} from "@/server/services/exams-service";

export interface FamilyDashboardData {
  todayIso: string;
  week: WeekRange;
  settings: AppSettingsDTO;
  topicPeriod: CurriculumPeriod;
  subjectProgress: SubjectProgressSummary[];
  needsReviewTopics: TopicViewDTO[];
  todayTasks: StudyTaskDTO[];
  weeklyStats: WeeklyQuestionStats;
  askDadQuestions: QuestionCardDTO[];
  dueRetryQuestions: QuestionCardDTO[];
  recentSessions: CoachingSessionViewDTO[];
  recentExams: MockExamDTO[];
  mathRadar: MistakeRadarSummary;
}

export async function getDashboardData(
  actor: { id: string; role: UserRole },
  options: { now?: Date; database?: AppDatabase } = {},
): Promise<FamilyDashboardData> {
  const database = options.database ?? db;
  const todayIso = getIstanbulDateString(options.now);
  const week = getIstanbulWeekRange(todayIso, options.now);

  const settings = await getAppSettings(database);
  const topicPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  const [
    periodTopics,
    weekTasks,
    allQuestions,
    recentSessions,
    recentExams,
    mathRadar,
  ] = await Promise.all([
    listTopicsByPeriod(actor, topicPeriod, undefined, database),
    listStudyTasksInRange(actor, week.startDate, week.endDate, database),
    listQuestionCards(actor, database),
    listCoachingSessions(actor, 4, database),
    listMockExams(actor, 10, database),
    getMathMistakeRadar(actor, database),
  ]);

  const subjectProgress = SUBJECT_CODES.map((code) =>
    calculateSubjectProgress(code, periodTopics),
  );

  const needsReviewTopics = periodTopics.filter((t) => t.needsReview);
  const todayTasks = weekTasks.filter((t) => t.scheduledDate === todayIso);
  const weeklyStats = computeWeeklyQuestionStats(
    weekTasks,
    settings.weeklyQuestionGoal,
  );

  const askDadQuestions = allQuestions.filter((q) => q.status === "ask_dad");
  const dueRetryQuestions = allQuestions.filter((q) =>
    isQuestionDueForRetry(q, todayIso),
  );

  return {
    todayIso,
    week,
    settings,
    topicPeriod,
    subjectProgress,
    needsReviewTopics,
    todayTasks,
    weeklyStats,
    askDadQuestions,
    dueRetryQuestions,
    recentSessions,
    recentExams,
    mathRadar,
  };
}
