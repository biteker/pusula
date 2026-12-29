import { requireAuth } from "@/server/session";
import { getAppSettings } from "@/server/services/settings-service";
import { listQuestionCards } from "@/server/services/questions-service";
import { listTopicsByPeriod } from "@/server/services/curriculum-service";
import { getIstanbulDateString } from "@/domain/time/istanbul";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import { QuestionsBoard } from "./questions-board";

export default async function SorularPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const actor = await requireAuth();
  const params = await searchParams;
  const settings = await getAppSettings();
  const todayIso = getIstanbulDateString();

  const topicPeriod: CurriculumPeriod =
    settings.activePeriod === "GRADE_8_LGS" ? "GRADE_8_LGS" : "GRADE_7";

  const [cards, topics] = await Promise.all([
    listQuestionCards(actor),
    listTopicsByPeriod(actor, topicPeriod),
  ]);

  const validTabs = ["ask_dad", "due_retry", "scheduled_retry", "archive"] as const;
  const initialTab = validTabs.includes(params.tab as (typeof validTabs)[number])
    ? (params.tab as (typeof validTabs)[number])
    : undefined;

  return (
    <QuestionsBoard
      actorRole={actor.role}
      todayIso={todayIso}
      initialTab={initialTab}
      cards={cards}
      topics={topics}
    />
  );
}
