import Link from "next/link";
import {
  ArrowRight,
  ArrowRightCircle,
  BookOpenCheck,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  Circle,
  HelpCircle,
  NotebookPen,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { requireAuth } from "@/server/session";
import { getDashboardData, type FamilyDashboardData } from "@/server/services/dashboard-service";
import { STUDY_PERIOD_LABELS } from "@/domain/validation/settings";
import {
  formatTurkishDayLabel,
  formatTurkishShortDate,
} from "@/domain/time/istanbul";
import {
  getSubjectLabelForPeriod,
  SUBJECT_DEFINITIONS,
} from "@/domain/curriculum/subjects";
import { TASK_TYPE_LABELS } from "@/domain/planning/weekly-stats";
import { MathMistakeRadarCard } from "@/components/exams/math-mistake-radar-card";
import { NetTrendChart } from "@/components/exams/net-trend-chart";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function HomePage() {
  const actor = await requireAuth();
  const data = await getDashboardData(actor);

  if (actor.role === "student") {
    return <StudentCockpit actorName={actor.name} data={data} />;
  }
  if (actor.role === "viewer") {
    return <ViewerCockpit actorName={actor.name} data={data} />;
  }
  return <CoachCockpit actorName={actor.name} data={data} />;
}

/* ============================================================================
 * 1. BABA (KOÇ & MATEMATİK ÖĞRETMENİ) KOKPİTİ
 * ============================================================================ */
function CoachCockpit({
  actorName,
  data,
}: {
  actorName: string;
  data: FamilyDashboardData;
}) {
  const periodInfo = STUDY_PERIOD_LABELS[data.settings.activePeriod];
  const latestSession = data.recentSessions[0] ?? null;
  const mathProgress =
    data.subjectProgress.find((s) => s.subjectCode === "MAT") ??
    data.subjectProgress[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-wide text-teal-700 uppercase">
            {formatTurkishDayLabel(data.todayIso, true)} · Baba Koçluk Kokpiti
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-stone-900">
            Merhaba {actorName}
          </h1>
          <p className="text-sm text-stone-600">{periodInfo.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dersler"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 text-xs font-bold text-white shadow-2xs hover:bg-teal-800"
          >
            <NotebookPen className="h-4 w-4" />
            <span>Ders Kaydı Gir</span>
          </Link>
          <Link
            href="/plan"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 text-xs font-bold text-stone-800 hover:bg-stone-50"
          >
            <CalendarCheck2 className="h-4 w-4 text-teal-700" />
            <span>Haftayı Planla</span>
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/sorular?tab=ask_dad" className="block">
          <Card className="h-full border-amber-200 bg-amber-50/40 p-4 transition-colors hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900">
                Babama Soracağım
              </span>
              <HelpCircle className="h-4.5 w-4.5 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-stone-900">
              {data.askDadQuestions.length}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Birlikte çözülmeyi bekleyen soru
            </p>
          </Card>
        </Link>

        <Link href="/plan" className="block">
          <Card className="h-full p-4 transition-colors hover:border-teal-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-800">
                Bu Hafta Soru Hacmi
              </span>
              <CalendarCheck2 className="h-4.5 w-4.5 text-teal-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-stone-900">
              {data.weeklyStats.totalSolvedQuestions}
              <span className="ml-1 text-sm font-semibold text-stone-500">
                / {data.weeklyStats.weeklyGoal}
              </span>
            </p>
            <p className="mt-1 text-xs text-stone-600">
              {data.weeklyStats.doneTasksCount} tamamlandı ·{" "}
              {data.weeklyStats.pendingTasksCount} planlı
            </p>
          </Card>
        </Link>

        <Link href="/konular" className="block">
          <Card className="h-full p-4 transition-colors hover:border-teal-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-800">
                Matematik Ustalığı
              </span>
              <BookOpenCheck className="h-4.5 w-4.5 text-teal-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-stone-900">
              %{mathProgress.progressPercent}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              {mathProgress.masteredTopics}/{mathProgress.totalTopics} konu tam
              ustalıkta
            </p>
          </Card>
        </Link>

        <Link href="/konular" className="block">
          <Card className="h-full p-4 transition-colors hover:border-amber-400">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700">
                Tekrar Gerekli Konular
              </span>
              <RotateCcw className="h-4.5 w-4.5 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-stone-900">
              {data.needsReviewTopics.length}
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Derste tekrar üzerinden geçilecek
            </p>
          </Card>
        </Link>
      </div>

      {/* Next Lesson Reminder + Pending Ask-Dad Queue */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Masadaki Sorular (&ldquo;Babama Soracağım&rdquo;)
            </h2>
            <Link
              href="/sorular?tab=ask_dad"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
            >
              <span>Tümünü Aç</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.askDadQuestions.length === 0 ? (
            <p className="text-xs text-stone-500">
              Harika! Şu an kutuda bekleyen çözülmemiş soru yok.
            </p>
          ) : (
            <div className="space-y-2">
              {data.askDadQuestions.slice(0, 3).map((q) => (
                <Link
                  key={q.id}
                  href="/sorular?tab=ask_dad"
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/30 p-3 hover:bg-amber-50/70"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="teal">
                        {SUBJECT_DEFINITIONS[q.subjectCode].shortLabel}
                      </Badge>
                      {q.topicTitle ? (
                        <span className="truncate text-xs font-bold text-stone-900">
                          {q.topicTitle}
                        </span>
                      ) : null}
                    </div>
                    {q.studentNote ? (
                      <p className="mt-1 truncate text-xs text-stone-600">
                        {q.studentNote}
                      </p>
                    ) : null}
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Son Ders &amp; Tekrar Listesi
            </h2>
            <Link
              href="/dersler"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
            >
              <span>Ders Masası</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {latestSession ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
              <p className="text-xs font-bold text-emerald-900">
                Son Ders ({formatTurkishShortDate(latestSession.sessionDate)}):{" "}
                {latestSession.title}
              </p>
              {latestSession.nextStepNote ? (
                <p className="mt-1.5 flex items-start gap-1.5 text-xs text-emerald-950">
                  <ArrowRightCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>
                    <strong>Bir Sonraki Adım:</strong>{" "}
                    {latestSession.nextStepNote}
                  </span>
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-xs text-stone-500">
              Henüz ders seansı kaydedilmedi.
            </p>
          )}

          {data.needsReviewTopics.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-stone-500 uppercase">
                Tekrar İşaretli Konular
              </p>
              <div className="flex flex-wrap gap-1.5">
                {data.needsReviewTopics.slice(0, 6).map((tp) => (
                  <Badge key={tp.id} variant="amber">
                    {SUBJECT_DEFINITIONS[tp.subjectCode].shortLabel}: {tp.title}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </Card>
      </div>

      {/* Math Mistake Radar & Net Charts */}
      <MathMistakeRadarCard radar={data.mathRadar} />
      <NetTrendChart exams={data.recentExams} />
    </div>
  );
}

/* ============================================================================
 * 2. KIZIM (ÖĞRENCİ) KOKPİTİ — Sıcak, Yargılamayan, Tek Dokunuşlu
 * ============================================================================ */
function StudentCockpit({
  actorName,
  data,
}: {
  actorName: string;
  data: FamilyDashboardData;
}) {
  const mathProgress =
    data.subjectProgress.find((s) => s.subjectCode === "MAT") ??
    data.subjectProgress[0];
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference -
    (data.weeklyStats.goalProgressPercent / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Warm Greeting + Prominent Camera CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-wide text-teal-700 uppercase">
            {formatTurkishDayLabel(data.todayIso, true)}
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-stone-900">
            İyi çalışmalar, {actorName}!
          </h1>
          <p className="text-sm text-stone-600">
            Adım adım, kendi hızında ilerliyoruz.
          </p>
        </div>

        <Link
          href="/sorular"
          className="inline-flex h-13 items-center justify-center gap-2.5 rounded-2xl bg-amber-600 px-5 text-sm font-extrabold text-white shadow-sm transition-transform hover:bg-amber-700 active:scale-[0.99]"
        >
          <Camera className="h-5 w-5" />
          <span>Kamerayla Babama Soru Sor</span>
        </Link>
      </div>

      {/* Due Mistake Notebook Banner (if any due today) */}
      {data.dueRetryQuestions.length > 0 ? (
        <Link href="/sorular?tab=due_retry" className="block">
          <Card className="border-teal-300 bg-teal-50/70 p-4 transition-colors hover:border-teal-500">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-amber-200">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-teal-950">
                    Bugün Tekrar Deneyeceğin {data.dueRetryQuestions.length} Soru
                    Var!
                  </p>
                  <p className="text-xs text-teal-800">
                    Daha önce birlikte çözdüğümüz soruları şimdi tek başına
                    fethetme zamanı.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-teal-800" />
            </div>
          </Card>
        </Link>
      ) : null}

      {/* Today's Plan + Weekly Question Goal Ring */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Bugünkü Planım
            </h2>
            <Link
              href="/plan"
              className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
            >
              <span>Haftalık Planı Aç</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.todayTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50/60 p-6 text-center">
              <p className="text-sm font-semibold text-stone-700">
                Bugün için bekleyen görev görünmüyor.
              </p>
              <p className="mt-1 text-xs text-stone-500">
                Yanlış Defterine göz atabilir veya serbest kitap okuyabilirsin.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.todayTasks.map((task) => (
                <Link
                  key={task.id}
                  href="/plan"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50/50 p-3.5 transition-colors hover:border-teal-300 hover:bg-white"
                >
                  <div className="flex items-start gap-3">
                    {task.status === "done" ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    ) : (
                      <Circle className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="teal">
                          {SUBJECT_DEFINITIONS[task.subjectCode].shortLabel}
                        </Badge>
                        <span className="text-[11px] text-stone-500">
                          {TASK_TYPE_LABELS[task.taskType]}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-stone-900">
                        {task.title}
                      </p>
                      {task.targetQuestions ? (
                        <p className="text-xs text-stone-500">
                          Hedef: {task.targetQuestions} soru
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <Badge
                    variant={task.status === "done" ? "emerald" : "stone"}
                  >
                    {task.status === "done"
                      ? `${task.solvedQuestions ?? 0} soru tamam`
                      : "Tamamla"}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Weekly Question Ring & Math Progress */}
        <Card className="flex flex-col justify-between p-5">
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              Haftalık Soru Halkası
            </h2>
            <p className="text-xs text-stone-500">
              Bu hafta çözdüğün toplam soru
            </p>
          </div>

          <div className="my-4 flex items-center gap-4">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  className="fill-none stroke-stone-200"
                  strokeWidth="9"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  className="fill-none stroke-teal-600 transition-all duration-500"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-extrabold text-stone-900">
                  %{data.weeklyStats.goalProgressPercent}
                </span>
              </div>
            </div>

            <div>
              <p className="text-2xl font-extrabold text-stone-900">
                {data.weeklyStats.totalSolvedQuestions}
              </p>
              <p className="text-xs text-stone-500">
                Hedef: {data.weeklyStats.weeklyGoal} soru
              </p>
              <p className="mt-1 text-xs font-semibold text-teal-800">
                {data.askDadQuestions.length} soru Babama Soracağım kutusunda
              </p>
            </div>
          </div>

          <Link
            href="/konular"
            className="block rounded-xl border border-stone-200 bg-stone-50 p-3 hover:border-teal-300"
          >
            <div className="flex items-center justify-between text-xs font-bold text-stone-800">
              <span>Matematik Haritam</span>
              <span className="text-teal-700">
                %{mathProgress.progressPercent}
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                className="h-full rounded-full bg-teal-600"
                style={{ width: `${mathProgress.progressPercent}%` }}
              />
            </div>
          </Link>
        </Card>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. ANNE (İZLEYİCİ) KOKPİTİ — Sade, Huzurlu, Tamamen Salt-Okunur Özet
 * ============================================================================ */
function ViewerCockpit({
  actorName,
  data,
}: {
  actorName: string;
  data: FamilyDashboardData;
}) {
  const periodInfo = STUDY_PERIOD_LABELS[data.settings.activePeriod];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-wide text-teal-700 uppercase">
            {formatTurkishDayLabel(data.todayIso, true)} · Aile İzleyici Özeti
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-stone-900">
            Hoş geldin, {actorName}
          </h1>
          <p className="text-sm text-stone-600">
            {data.settings.studentDisplayName} · {periodInfo.title}
          </p>
        </div>
        <Badge variant="amber">Salt-Okunur Görünüm</Badge>
      </div>

      {/* Peaceful Weekly Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-bold text-stone-500">
            Bu Hafta Çözülen Soru
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-stone-900">
            {data.weeklyStats.totalSolvedQuestions}
            <span className="ml-1 text-sm font-medium text-stone-500">
              / {data.weeklyStats.weeklyGoal}
            </span>
          </p>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-200">
            <div
              className="h-full rounded-full bg-teal-600"
              style={{ width: `${data.weeklyStats.goalProgressPercent}%` }}
            />
          </div>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-bold text-stone-500">
            Haftalık Görev Temposu
          </p>
          <p className="mt-1.5 text-3xl font-extrabold text-emerald-700">
            {data.weeklyStats.doneTasksCount}
            <span className="ml-1.5 text-sm font-medium text-stone-600">
              tamamlanan görev
            </span>
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {data.weeklyStats.pendingTasksCount} planlı görev devam ediyor
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-bold text-stone-500">
            Son Birlikte Çalışma
          </p>
          {data.recentSessions[0] ? (
            <>
              <p className="mt-1.5 truncate text-sm font-extrabold text-stone-900">
                {data.recentSessions[0].title}
              </p>
              <p className="mt-1 text-xs text-stone-500">
                {formatTurkishDayLabel(data.recentSessions[0].sessionDate)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-xs text-stone-500">Henüz kayıt yok</p>
          )}
        </Card>
      </div>

      {/* Subject Completion Bars + Recent Shared Lesson Summaries */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-extrabold text-stone-900">
            Ders &amp; Müfredat İlerlemesi
          </h2>
          <div className="space-y-2.5">
            {data.subjectProgress.map((sp) => (
              <div key={sp.subjectCode} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-800">
                    {getSubjectLabelForPeriod(
                      sp.subjectCode,
                      data.settings.activePeriod,
                    )}
                  </span>
                  <span className="font-extrabold text-teal-800">
                    %{sp.progressPercent} ({sp.masteredTopics}/{sp.totalTopics})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-teal-600"
                    style={{ width: `${sp.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-stone-900">
              Son Baba–Kız Ders Özetleri
            </h2>
            <Link
              href="/dersler"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              Tümünü Gör
            </Link>
          </div>

          {data.recentSessions.length === 0 ? (
            <p className="text-xs text-stone-500">
              Henüz ders kaydı girilmemiş.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.recentSessions.slice(0, 3).map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-stone-200/90 bg-stone-50/50 p-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-stone-900">{s.title}</span>
                    <span className="text-stone-500">
                      {formatTurkishShortDate(s.sessionDate)}
                    </span>
                  </div>
                  {s.sharedSummary ? (
                    <p className="mt-1 text-xs leading-relaxed text-stone-700">
                      {s.sharedSummary}
                    </p>
                  ) : null}
                  {s.nextStepNote ? (
                    <p className="mt-1 text-xs font-semibold text-teal-800">
                      Sonraki Adım: {s.nextStepNote}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Net Development Trend Charts */}
      <NetTrendChart exams={data.recentExams} />
    </div>
  );
}
