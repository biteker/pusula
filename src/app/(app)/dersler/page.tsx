import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import { listCoachingSessions } from "@/server/services/coaching-service";
import { listTopicsByPeriod } from "@/server/services/curriculum-service";
import { getIstanbulDateString } from "@/domain/time/istanbul";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import { SessionsBoard } from "./sessions-board";

export default async function DerslerPage() {
  const actor = await requireAuth();
  const settings = await getAppSettings();
  const todayIso = getIstanbulDateString();

  const topicPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  const [sessions, topics] = await Promise.all([
    listCoachingSessions(actor, 30),
    listTopicsByPeriod(actor, topicPeriod),
  ]);

  return (
    <SessionsBoard
      actorRole={actor.role}
      todayIso={todayIso}
      sessions={sessions}
      topics={topics}
    />
  );
}
