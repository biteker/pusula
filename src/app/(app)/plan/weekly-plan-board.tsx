"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookMarked,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  addDaysIso,
  formatTurkishDayLabel,
  formatTurkishShortDate,
  type WeekRange,
} from "@/domain/time/istanbul";
import {
  SUBJECT_CODES,
  SUBJECT_DEFINITIONS,
  type SubjectCode,
} from "@/domain/curriculum/subjects";
import {
  computeWeeklyQuestionStats,
  TASK_STATUS_LABELS,
  TASK_TYPE_LABELS,
  TASK_TYPES,
  type TaskType,
} from "@/domain/planning/weekly-stats";
import type { UserRole } from "@/domain/rbac/permissions";
import type { StudyPeriod } from "@/domain/validation/settings";
import type { ResourceDTO, StudyTaskDTO } from "@/server/services/planning-service";
import type { TopicViewDTO } from "@/server/services/curriculum-service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  completeStudyTaskAction,
  createResourceAction,
  createStudyTaskAction,
  deleteStudyTaskAction,
  moveStudyTaskAction,
  reopenStudyTaskAction,
  toggleResourceActiveAction,
} from "./actions";

const SUBJECT_BAR_COLORS: Record<SubjectCode, string> = {
  MAT: "bg-teal-600",
  FEN: "bg-emerald-500",
  TUR: "bg-indigo-500",
  SOS_INK: "bg-amber-500",
  DIN: "bg-cyan-500",
  ING: "bg-violet-500",
};

export function WeeklyPlanBoard({
  actorRole,
  activePeriod,
  weeklyGoal,
  todayIso,
  week,
  tasks,
  resources,
  topics,
}: {
  actorRole: UserRole;
  activePeriod: StudyPeriod;
  weeklyGoal: number;
  todayIso: string;
  week: WeekRange;
  tasks: StudyTaskDTO[];
  resources: ResourceDTO[];
  topics: TopicViewDTO[];
}) {
  const router = useRouter();
  const isCoach = actorRole === "coach";
  const canCompleteOrMove = actorRole === "coach" || actorRole === "student";

  const stats = computeWeeklyQuestionStats(tasks, weeklyGoal);

  // Task creation state (Coach)
  const [showAddTaskForDate, setShowAddTaskForDate] = React.useState<string | null>(
    null,
  );
  const [taskSubject, setTaskSubject] = React.useState<SubjectCode>("MAT");
  const [taskType, setTaskType] = React.useState<TaskType>("question_practice");
  const [taskTopicId, setTaskTopicId] = React.useState<string>("");
  const [taskResourceId, setTaskResourceId] = React.useState<string>("");
  const [taskTitle, setTaskTitle] = React.useState<string>("");
  const [taskTargetQ, setTaskTargetQ] = React.useState<string>("25");
  const [taskNote, setTaskNote] = React.useState<string>("");
  const [submittingTask, setSubmittingTask] = React.useState(false);

  // Complete task modal/drawer state (Coach & Student)
  const [completingTaskId, setCompletingTaskId] = React.useState<string | null>(null);
  const [solvedQ, setSolvedQ] = React.useState<string>("");
  const [correctQ, setCorrectQ] = React.useState<string>("");
  const [wrongQ, setWrongQ] = React.useState<string>("");
  const [completeError, setCompleteError] = React.useState<string | null>(null);

  // Move task drawer state (Coach & Student)
  const [movingTaskId, setMovingTaskId] = React.useState<string | null>(null);
  const [moveTargetDate, setMoveTargetDate] = React.useState<string>("");

  // Resource Bookshelf state
  const [showShelf, setShowShelf] = React.useState(false);
  const [resSubject, setResSubject] = React.useState<SubjectCode>("MAT");
  const [resTitle, setResTitle] = React.useState("");
  const [resPublisher, setResPublisher] = React.useState("");
  const [addingRes, setAddingRes] = React.useState(false);

  const prevWeekAnchor = addDaysIso(week.startDate, -7);
  const nextWeekAnchor = addDaysIso(week.startDate, 7);

  async function handleCreateTask(e: React.FormEvent, scheduledDate: string) {
    e.preventDefault();
    setSubmittingTask(true);
    const res = await createStudyTaskAction({
      scheduledDate,
      subjectCode: taskSubject,
      taskType,
      topicId: taskTopicId || null,
      resourceId: taskResourceId || null,
      title: taskTitle,
      targetQuestions: taskTargetQ ? Number(taskTargetQ) : null,
      note: taskNote || null,
    });
    setSubmittingTask(false);
    if (res.ok) {
      setTaskTitle("");
      setTaskNote("");
      setShowAddTaskForDate(null);
      router.refresh();
    }
  }

  async function handleCompleteSubmit(e: React.FormEvent, taskId: string) {
    e.preventDefault();
    setCompleteError(null);
    const res = await completeStudyTaskAction({
      taskId,
      solvedQuestions: solvedQ ? Number(solvedQ) : 0,
      correctCount: correctQ !== "" ? Number(correctQ) : null,
      wrongCount: wrongQ !== "" ? Number(wrongQ) : null,
    });
    if (!res.ok) {
      setCompleteError(res.message ?? "Kaydedilemedi.");
      return;
    }
    setCompletingTaskId(null);
    router.refresh();
  }

  async function handleMoveSubmit(e: React.FormEvent, taskId: string) {
    e.preventDefault();
    if (!moveTargetDate) return;
    const res = await moveStudyTaskAction({
      taskId,
      newScheduledDate: moveTargetDate,
    });
    if (res.ok) {
      setMovingTaskId(null);
      router.refresh();
    }
  }

  async function handleAddResource(e: React.FormEvent) {
    e.preventDefault();
    setAddingRes(true);
    const res = await createResourceAction({
      period: activePeriod,
      subjectCode: resSubject,
      title: resTitle,
      publisher: resPublisher || null,
    });
    setAddingRes(false);
    if (res.ok) {
      setResTitle("");
      setResPublisher("");
      router.refresh();
    }
  }

  const subjectFilteredTopics = topics.filter((t) => t.subjectCode === taskSubject);
  const subjectFilteredResources = resources.filter(
    (r) => r.isActive && r.subjectCode === taskSubject,
  );

  return (
    <div className="space-y-6">
      {/* Header & Week Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Haftalık Çalışma Planı
          </h1>
          <p className="mt-0.5 text-sm text-stone-600">
            {formatTurkishShortDate(week.startDate)} –{" "}
            {formatTurkishShortDate(week.endDate)} haftası
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-2xl border border-stone-200 bg-white p-1">
            <Link
              href={`/plan?date=${prevWeekAnchor}`}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100"
              aria-label="Önceki Hafta"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href="/plan"
              className="px-3 text-xs font-bold text-stone-800 hover:text-teal-700"
            >
              Bu Hafta
            </Link>
            <Link
              href={`/plan?date=${nextWeekAnchor}`}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100"
              aria-label="Sonraki Hafta"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowShelf((v) => !v)}
          >
            <BookMarked className="h-4 w-4 text-teal-700" />
            <span>Kaynak Kitap Rafı ({resources.filter((r) => r.isActive).length})</span>
          </Button>
        </div>
      </div>

      {/* Weekly Question Counter & Subject Distribution Card */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold tracking-wide text-teal-700 uppercase">
              Haftalık Soru Sayacı
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-stone-900">
                {stats.totalSolvedQuestions}
              </span>
              <span className="text-sm font-medium text-stone-500">
                / {stats.weeklyGoal} hedef soru (%{stats.goalProgressPercent})
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-600">
              {stats.doneTasksCount} görev tamamlandı · {stats.pendingTasksCount}{" "}
              planlı görev
            </p>
          </div>

          <div className="w-full sm:max-w-xs">
            <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200/80">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${stats.goalProgressPercent}%` }}
              />
            </div>

            {stats.bySubject.length > 0 ? (
              <div className="mt-3 space-y-1.5">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  {stats.bySubject.map((item) => (
                    <div
                      key={item.subjectCode}
                      className={SUBJECT_BAR_COLORS[item.subjectCode]}
                      style={{ width: `${Math.max(4, item.sharePercent)}%` }}
                      title={`${SUBJECT_DEFINITIONS[item.subjectCode].shortLabel}: ${item.solvedQuestions} soru`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-stone-600">
                  {stats.bySubject.map((item) => (
                    <span key={item.subjectCode}>
                      {SUBJECT_DEFINITIONS[item.subjectCode].shortLabel}:{" "}
                      <strong className="text-stone-900">
                        {item.solvedQuestions}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      {/* Collapsible Resource Bookshelf */}
      {showShelf ? (
        <Card className="border-teal-200 bg-teal-50/20">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                Kaynak Kitap Rafı
              </h2>
              <p className="text-xs text-stone-600">
                Görev atarken hızlı seçmek için evde kullandığınız soru bankalarını ve
                fasikülleri ekleyin.
              </p>
            </div>
          </div>

          {isCoach ? (
            <form
              onSubmit={handleAddResource}
              className="mb-4 grid gap-2.5 sm:grid-cols-4"
            >
              <select
                value={resSubject}
                onChange={(e) => setResSubject(e.target.value as SubjectCode)}
                className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold"
              >
                {SUBJECT_CODES.map((c) => (
                  <option key={c} value={c}>
                    {SUBJECT_DEFINITIONS[c].shortLabel}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Örn: 7. Sınıf Fenomen Matematik"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                className="h-10 rounded-xl border border-stone-300 bg-white px-3 text-xs sm:col-span-2"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Yayın (opsiyonel)"
                  value={resPublisher}
                  onChange={(e) => setResPublisher(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
                <Button type="submit" size="sm" className="h-10 shrink-0" disabled={addingRes}>
                  Ekle
                </Button>
              </div>
            </form>
          ) : null}

          {resources.length === 0 ? (
            <p className="text-xs text-stone-500">
              Henüz kaynak kitap tanımlanmadı.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border bg-white p-3",
                    res.isActive ? "border-stone-200" : "border-stone-200 opacity-55",
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="teal">
                        {SUBJECT_DEFINITIONS[res.subjectCode].shortLabel}
                      </Badge>
                      {res.publisher ? (
                        <span className="truncate text-[11px] text-stone-500">
                          {res.publisher}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 truncate text-xs font-bold text-stone-900">
                      {res.title}
                    </p>
                  </div>

                  {isCoach ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleResourceActiveAction({
                          resourceId: res.id,
                          isActive: !res.isActive,
                        });
                        router.refresh();
                      }}
                      className="shrink-0 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                    >
                      {res.isActive ? "Arşivle" : "Aktifleştir"}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* 7-Day Daily Cards */}
      <div className="space-y-4">
        {week.days.map((dayIso) => {
          const isToday = dayIso === todayIso;
          const dayTasks = tasks.filter((t) => t.scheduledDate === dayIso);
          const daySolved = dayTasks.reduce(
            (sum, t) => sum + (t.solvedQuestions ?? 0),
            0,
          );
          const isAddingHere = showAddTaskForDate === dayIso;

          return (
            <Card
              key={dayIso}
              className={cn(
                "p-4 sm:p-5",
                isToday ? "border-teal-500 ring-2 ring-teal-600/15" : "",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-stone-900">
                    {formatTurkishDayLabel(dayIso, true)}
                  </h2>
                  {isToday ? <Badge variant="teal">Bugün</Badge> : null}
                </div>

                <div className="flex items-center gap-2">
                  {daySolved > 0 ? (
                    <Badge variant="emerald">{daySolved} soru çözüldü</Badge>
                  ) : null}
                  {isCoach ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setShowAddTaskForDate(isAddingHere ? null : dayIso)
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Görev Planla</span>
                    </Button>
                  ) : null}
                </div>
              </div>

              {isCoach && isAddingHere ? (
                <form
                  onSubmit={(e) => handleCreateTask(e, dayIso)}
                  className="mt-4 space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Ders
                      </label>
                      <select
                        value={taskSubject}
                        onChange={(e) => {
                          setTaskSubject(e.target.value as SubjectCode);
                          setTaskTopicId("");
                          setTaskResourceId("");
                        }}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold"
                      >
                        {SUBJECT_CODES.map((c) => (
                          <option key={c} value={c}>
                            {SUBJECT_DEFINITIONS[c].shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Çalışma Türü
                      </label>
                      <select
                        value={taskType}
                        onChange={(e) => setTaskType(e.target.value as TaskType)}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold"
                      >
                        {TASK_TYPES.map((tt) => (
                          <option key={tt} value={tt}>
                            {TASK_TYPE_LABELS[tt]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Hedef Soru (opsiyonel)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={taskTargetQ}
                        onChange={(e) => setTaskTargetQ(e.target.value)}
                        placeholder="Örn: 25"
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Konu Bağlantısı (opsiyonel)
                      </label>
                      <select
                        value={taskTopicId}
                        onChange={(e) => setTaskTopicId(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                      >
                        <option value="">— Konu seçin —</option>
                        {subjectFilteredTopics.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Kaynak Kitap (opsiyonel)
                      </label>
                      <select
                        value={taskResourceId}
                        onChange={(e) => setTaskResourceId(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                      >
                        <option value="">— Kaynak kitap seçin —</option>
                        {subjectFilteredResources.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Görev Başlığı
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: Oran-Orantı Test 3 ve 4"
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">
                        Kısa Not (opsiyonel)
                      </label>
                      <input
                        type="text"
                        placeholder="Örn: Çözemediklerini Soru Kutusuna gönder"
                        value={taskNote}
                        onChange={(e) => setTaskNote(e.target.value)}
                        className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowAddTaskForDate(null)}
                    >
                      İptal
                    </Button>
                    <Button type="submit" size="sm" disabled={submittingTask}>
                      {submittingTask ? "Ekleniyor..." : "Görevi Ekle"}
                    </Button>
                  </div>
                </form>
              ) : null}

              {/* Tasks list for this day */}
              {dayTasks.length === 0 ? (
                <p className="mt-3 text-xs text-stone-400">
                  Bu gün için planlanmış görev yok.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {dayTasks.map((task) => {
                    const isCompleting = completingTaskId === task.id;
                    const isMoving = movingTaskId === task.id;

                    return (
                      <div
                        key={task.id}
                        className={cn(
                          "rounded-2xl border p-3.5 transition-colors",
                          task.status === "done"
                            ? "border-emerald-200 bg-emerald-50/30"
                            : task.status === "moved"
                              ? "border-stone-200 bg-stone-50/70 opacity-75"
                              : "border-stone-200 bg-white",
                        )}
                      >
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            {task.status === "done" ? (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            ) : task.status === "moved" ? (
                              <ArrowRight className="mt-0.5 h-5 w-5 shrink-0 text-stone-400" />
                            ) : (
                              <Circle className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
                            )}

                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="teal">
                                  {SUBJECT_DEFINITIONS[task.subjectCode].shortLabel}
                                </Badge>
                                <span className="text-[11px] font-medium text-stone-500">
                                  {TASK_TYPE_LABELS[task.taskType]}
                                </span>
                                {task.status !== "pending" ? (
                                  <Badge
                                    variant={
                                      task.status === "done" ? "emerald" : "stone"
                                    }
                                  >
                                    {TASK_STATUS_LABELS[task.status]}
                                  </Badge>
                                ) : null}
                              </div>

                              <p
                                className={cn(
                                  "mt-1 text-sm font-bold",
                                  task.status === "moved"
                                    ? "text-stone-500 line-through"
                                    : "text-stone-900",
                                )}
                              >
                                {task.title}
                              </p>

                              <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
                                {task.resourceTitle ? (
                                  <span>Kaynak: {task.resourceTitle}</span>
                                ) : null}
                                {task.topicTitle ? (
                                  <span>Konu: {task.topicTitle}</span>
                                ) : null}
                                {task.targetQuestions ? (
                                  <span>Hedef: {task.targetQuestions} soru</span>
                                ) : null}
                                {task.status === "done" &&
                                task.solvedQuestions !== null ? (
                                  <span className="font-semibold text-emerald-800">
                                    Çözülen: {task.solvedQuestions} soru
                                    {task.correctCount !== null ||
                                    task.wrongCount !== null
                                      ? ` (${task.correctCount ?? 0}D / ${task.wrongCount ?? 0}Y)`
                                      : ""}
                                  </span>
                                ) : null}
                              </div>

                              {task.note ? (
                                <p className="mt-1 text-xs text-stone-500 italic">
                                  {task.note}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-wrap items-center gap-1.5 pl-8 sm:pl-0">
                            {canCompleteOrMove && task.status === "pending" ? (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => {
                                    setSolvedQ(
                                      task.targetQuestions
                                        ? String(task.targetQuestions)
                                        : "20",
                                    );
                                    setCorrectQ("");
                                    setWrongQ("");
                                    setCompleteError(null);
                                    setMovingTaskId(null);
                                    setCompletingTaskId(
                                      isCompleting ? null : task.id,
                                    );
                                  }}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Tamamladım</span>
                                </Button>

                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setMoveTargetDate(addDaysIso(dayIso, 1));
                                    setCompletingTaskId(null);
                                    setMovingTaskId(isMoving ? null : task.id);
                                  }}
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  <span>Kaydır</span>
                                </Button>
                              </>
                            ) : null}

                            {canCompleteOrMove && task.status === "done" ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await reopenStudyTaskAction(task.id);
                                  router.refresh();
                                }}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-stone-200 bg-white px-2.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>Geri Al</span>
                              </button>
                            ) : null}

                            {isCoach ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteStudyTaskAction(task.id);
                                  router.refresh();
                                }}
                                title="Görevi Sil"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {/* Inline Complete Form */}
                        {isCompleting ? (
                          <form
                            onSubmit={(e) => handleCompleteSubmit(e, task.id)}
                            className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
                          >
                            <div className="grid grid-cols-3 gap-2.5">
                              <div>
                                <label className="mb-1 block text-[11px] font-bold text-stone-700">
                                  Çözülen Soru
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={500}
                                  required
                                  value={solvedQ}
                                  onChange={(e) => setSolvedQ(e.target.value)}
                                  className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-bold"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                                  Doğru (ops.)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={500}
                                  value={correctQ}
                                  onChange={(e) => setCorrectQ(e.target.value)}
                                  className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                                  Yanlış (ops.)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={500}
                                  value={wrongQ}
                                  onChange={(e) => setWrongQ(e.target.value)}
                                  className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs"
                                />
                              </div>
                            </div>

                            {completeError ? (
                              <p className="mt-2 text-xs font-semibold text-amber-800">
                                {completeError}
                              </p>
                            ) : null}

                            <div className="mt-2.5 flex justify-end gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setCompletingTaskId(null)}
                              >
                                Vazgeç
                              </Button>
                              <Button type="submit" size="sm">
                                Kaydet &amp; Tamamla
                              </Button>
                            </div>
                          </form>
                        ) : null}

                        {/* Inline Move Task Form */}
                        {isMoving ? (
                          <form
                            onSubmit={(e) => handleMoveSubmit(e, task.id)}
                            className="mt-3 flex flex-wrap items-end justify-between gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3"
                          >
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-stone-700">
                                Hangi güne kaydıralım?
                              </label>
                              <input
                                type="date"
                                required
                                value={moveTargetDate}
                                onChange={(e) => setMoveTargetDate(e.target.value)}
                                className="h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs"
                              />
                            </div>
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setMovingTaskId(null)}
                              >
                                Vazgeç
                              </Button>
                              <Button type="submit" size="sm" variant="secondary">
                                O Güne Taşı
                              </Button>
                            </div>
                          </form>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
