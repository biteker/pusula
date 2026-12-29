import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import {
  getMathMistakeRadar,
  listMockExams,
} from "@/server/services/exams-service";
import { listTopicsByPeriod } from "@/server/services/curriculum-service";
import { getIstanbulDateString } from "@/domain/time/istanbul";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import { ExamsBoard } from "./exams-board";

export default async function DenemelerPage() {
  const actor = await requireAuth();
  const settings = await getAppSettings();
  const todayIso = getIstanbulDateString();

  const topicPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  const [exams, mathRadar, topics] = await Promise.all([
    listMockExams(actor, 40),
    getMathMistakeRadar(actor),
    listTopicsByPeriod(actor, topicPeriod),
  ]);

  return (
    <ExamsBoard
      actor={{ id: actor.id, role: actor.role }}
      activePeriod={settings.activePeriod}
      todayIso={todayIso}
      exams={exams}
      mathRadar={mathRadar}
      topics={topics}
    />
  );
}
