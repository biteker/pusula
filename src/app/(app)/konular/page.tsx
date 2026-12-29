import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import {
  countTopicsInDatabase,
  listTopicsByPeriod,
  seedDefaultTopics,
} from "@/server/services/curriculum-service";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import { CurriculumBoard } from "./curriculum-board";

export default async function KonularPage() {
  const actor = await requireAuth();
  const settings = await getAppSettings();

  // Self-heal if DB has not seeded topics yet
  const totalCount = await countTopicsInDatabase();
  if (totalCount === 0) {
    await seedDefaultTopics();
  }

  const [grade7Topics, grade8Topics] = await Promise.all([
    listTopicsByPeriod(actor, "GRADE_7"),
    listTopicsByPeriod(actor, "GRADE_8_LGS"),
  ]);

  const defaultPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  return (
    <CurriculumBoard
      actorRole={actor.role}
      defaultPeriod={defaultPeriod}
      initialGrade7Topics={grade7Topics}
      initialGrade8Topics={grade8Topics}
    />
  );
}
