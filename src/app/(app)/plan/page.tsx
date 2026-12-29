import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import {
  listResources,
  listStudyTasksInRange,
} from "@/server/services/planning-service";
import { listTopicsByPeriod } from "@/server/services/curriculum-service";
import {
  getIstanbulDateString,
  getIstanbulWeekRange,
  parseIsoDateUtc,
} from "@/domain/time/istanbul";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import { WeeklyPlanBoard } from "./weekly-plan-board";

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const actor = await requireAuth();
  const params = await searchParams;
  const todayIso = getIstanbulDateString();

  let anchorIso = todayIso;
  if (params.date) {
    try {
      parseIsoDateUtc(params.date);
      anchorIso = params.date;
    } catch {
      anchorIso = todayIso;
    }
  }

  const week = getIstanbulWeekRange(anchorIso);
  const settings = await getAppSettings();
  const topicPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  const [tasks, resources, topics] = await Promise.all([
    listStudyTasksInRange(actor, week.startDate, week.endDate),
    listResources(actor),
    listTopicsByPeriod(actor, topicPeriod),
  ]);

  return (
    <WeeklyPlanBoard
      actorRole={actor.role}
      activePeriod={settings.activePeriod}
      weeklyGoal={settings.weeklyQuestionGoal}
      todayIso={todayIso}
      week={week}
      tasks={tasks}
      resources={resources}
      topics={topics}
    />
  );
}
