"use client";

import * as React from "react";
import {
  BookmarkCheck,
  Check,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  calculateSubjectProgress,
  deriveMathTopicStatus,
  getSubjectLabelForPeriod,
  SUBJECT_CODES,
  SUBJECT_DEFINITIONS,
  TOPIC_STATUS_LABELS,
  TOPIC_STATUSES,
  type SubjectCode,
  type TopicStatus,
} from "@/domain/curriculum/subjects";
import type { CurriculumPeriod } from "@/domain/curriculum/default-topics";
import type { UserRole } from "@/domain/rbac/permissions";
import type { CoachTopicDTO, TopicViewDTO } from "@/server/services/curriculum-service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  createTopicAction,
  editTopicAction,
  saveTopicCoachNoteAction,
  toggleNeedsReviewAction,
  updateGeneralTopicStatusAction,
  updateMathMasteryAction,
} from "./actions";

function hasCoachNoteField(topic: TopicViewDTO): topic is CoachTopicDTO {
  return "coachNote" in topic;
}

export function CurriculumBoard({
  actorRole,
  defaultPeriod,
  initialGrade7Topics,
  initialGrade8Topics,
}: {
  actorRole: UserRole;
  defaultPeriod: CurriculumPeriod;
  initialGrade7Topics: TopicViewDTO[];
  initialGrade8Topics: TopicViewDTO[];
}) {
  const isCoach = actorRole === "coach";
  const [period, setPeriod] = React.useState<CurriculumPeriod>(defaultPeriod);
  const [selectedSubject, setSelectedSubject] = React.useState<SubjectCode>("MAT");
  const [showOnlyReview, setShowOnlyReview] = React.useState(false);

  const [topicsMap, setTopicsMap] = React.useState<
    Record<CurriculumPeriod, TopicViewDTO[]>
  >({
    GRADE_7: initialGrade7Topics,
    GRADE_8_LGS: initialGrade8Topics,
  });

  React.useEffect(() => {
    setTopicsMap({
      GRADE_7: initialGrade7Topics,
      GRADE_8_LGS: initialGrade8Topics,
    });
  }, [initialGrade7Topics, initialGrade8Topics]);

  const [showAddForm, setShowAddForm] = React.useState(false);
  const [newTheme, setNewTheme] = React.useState("");
  const [newTitle, setNewTitle] = React.useState("");
  const [addingTopic, setAddingTopic] = React.useState(false);

  const [editingTopicId, setEditingTopicId] = React.useState<string | null>(null);
  const [editTheme, setEditTheme] = React.useState("");
  const [editTitle, setEditTitle] = React.useState("");
  const [editOrder, setEditOrder] = React.useState(1);

  const [openNoteTopicId, setOpenNoteTopicId] = React.useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = React.useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = React.useState<string | null>(null);

  const periodTopics = topicsMap[period];

  function patchLocalTopic(
    topicId: string,
    updater: (prev: TopicViewDTO) => TopicViewDTO,
  ) {
    setTopicsMap((prev) => ({
      ...prev,
      [period]: prev[period].map((t) => (t.id === topicId ? updater(t) : t)),
    }));
  }

  async function handleMathToggle(
    topic: TopicViewDTO,
    field: "conceptLearned" | "basicSolved" | "newGenSolved",
  ) {
    if (!isCoach) return;
    const nextFlags = {
      conceptLearned:
        field === "conceptLearned" ? !topic.conceptLearned : topic.conceptLearned,
      basicSolved: field === "basicSolved" ? !topic.basicSolved : topic.basicSolved,
      newGenSolved:
        field === "newGenSolved" ? !topic.newGenSolved : topic.newGenSolved,
    };
    const nextStatus = deriveMathTopicStatus(nextFlags);

    patchLocalTopic(topic.id, (prev) => ({
      ...prev,
      ...nextFlags,
      status: nextStatus,
    }));

    const res = await updateMathMasteryAction({
      topicId: topic.id,
      ...nextFlags,
    });
    if (!res.ok) {
      patchLocalTopic(topic.id, () => topic);
    }
  }

  async function handleStatusChange(topic: TopicViewDTO, status: TopicStatus) {
    if (!isCoach) return;
    patchLocalTopic(topic.id, (prev) => ({ ...prev, status }));
    const res = await updateGeneralTopicStatusAction({
      topicId: topic.id,
      status,
    });
    if (!res.ok) {
      patchLocalTopic(topic.id, () => topic);
    }
  }

  async function handleToggleNeedsReview(topic: TopicViewDTO) {
    if (!isCoach) return;
    const nextReview = !topic.needsReview;
    patchLocalTopic(topic.id, (prev) => ({ ...prev, needsReview: nextReview }));
    const res = await toggleNeedsReviewAction({
      topicId: topic.id,
      needsReview: nextReview,
    });
    if (!res.ok) {
      patchLocalTopic(topic.id, () => topic);
    }
  }

  async function handleSaveCoachNote(topic: TopicViewDTO) {
    if (!isCoach) return;
    setSavingNoteId(topic.id);
    const draft = noteDrafts[topic.id] ?? "";
    const res = await saveTopicCoachNoteAction({
      topicId: topic.id,
      coachNote: draft.trim().length > 0 ? draft.trim() : null,
    });
    if (res.ok && res.topic) {
      patchLocalTopic(topic.id, () => res.topic!);
      setOpenNoteTopicId(null);
    }
    setSavingNoteId(null);
  }

  async function handleAddTopic(e: React.FormEvent) {
    e.preventDefault();
    if (!isCoach) return;
    setAddingTopic(true);
    const res = await createTopicAction({
      period,
      subjectCode: selectedSubject,
      themeTitle: newTheme,
      title: newTitle,
    });
    if (res.ok && res.topic) {
      setTopicsMap((prev) => ({
        ...prev,
        [period]: [...prev[period], res.topic!],
      }));
      setNewTitle("");
      setShowAddForm(false);
    }
    setAddingTopic(false);
  }

  async function handleEditTopicSave(e: React.FormEvent, topicId: string) {
    e.preventDefault();
    if (!isCoach) return;
    const res = await editTopicAction({
      topicId,
      themeTitle: editTheme,
      title: editTitle,
      sortOrder: editOrder,
    });
    if (res.ok && res.topic) {
      patchLocalTopic(topicId, () => res.topic!);
      setEditingTopicId(null);
    }
  }

  const subjectSummaries = SUBJECT_CODES.map((code) =>
    calculateSubjectProgress(code, periodTopics),
  );
  const currentSummary =
    subjectSummaries.find((s) => s.subjectCode === selectedSubject) ??
    calculateSubjectProgress(selectedSubject, []);

  const filteredTopics = periodTopics
    .filter((t) => t.subjectCode === selectedSubject)
    .filter((t) => (!showOnlyReview ? true : t.needsReview))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  // Group by themeTitle preserving order
  const themeGroups: Array<{ themeTitle: string; items: TopicViewDTO[] }> = [];
  for (const t of filteredTopics) {
    const existing = themeGroups.find((g) => g.themeTitle === t.themeTitle);
    if (existing) {
      existing.items.push(t);
    } else {
      themeGroups.push({ themeTitle: t.themeTitle, items: [t] });
    }
  }

  return (
    <div className="space-y-6">
      {/* Period Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Konu &amp; Matematik Ustalık Haritası
          </h1>
          <p className="mt-0.5 text-sm text-stone-600">
            {isCoach
              ? "Matematik konularında Konu → Klasik → Yeni Nesil adımlarını tek dokunuşla işaretleyin."
              : "7. sınıftan LGS'ye tüm derslerdeki konu ilerlemesi."}
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-stone-200 bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setPeriod("GRADE_7")}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer",
              period === "GRADE_7"
                ? "bg-teal-700 text-white"
                : "text-stone-600 hover:text-stone-900",
            )}
          >
            7. Sınıf (Maarif)
          </button>
          <button
            type="button"
            onClick={() => setPeriod("GRADE_8_LGS")}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer",
              period === "GRADE_8_LGS"
                ? "bg-teal-700 text-white"
                : "text-stone-600 hover:text-stone-900",
            )}
          >
            8. Sınıf LGS
          </button>
        </div>
      </div>

      {/* 6 Branch Cards with Instant Progress Bars */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {subjectSummaries.map((summary) => {
          const def = SUBJECT_DEFINITIONS[summary.subjectCode];
          const active = selectedSubject === summary.subjectCode;
          return (
            <button
              key={summary.subjectCode}
              type="button"
              onClick={() => setSelectedSubject(summary.subjectCode)}
              className={cn(
                "flex flex-col justify-between rounded-2xl border p-3 text-left transition-all cursor-pointer",
                active
                  ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-600/20"
                  : "border-stone-200/90 bg-white hover:border-stone-300",
              )}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-xs font-extrabold text-stone-900">
                  {summary.subjectCode === "SOS_INK"
                    ? period === "GRADE_8_LGS"
                      ? "İnkılap"
                      : "Sosyal"
                    : def.shortLabel}
                </span>
                <span className="text-xs font-extrabold text-teal-700">
                  %{summary.progressPercent}
                </span>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200/80">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    summary.subjectCode === "MAT" ? "bg-teal-600" : "bg-emerald-600",
                  )}
                  style={{ width: `${summary.progressPercent}%` }}
                />
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                <span>
                  {summary.masteredTopics}/{summary.totalTopics} konu
                </span>
                {summary.needsReviewCount > 0 ? (
                  <span className="font-semibold text-amber-700">
                    {summary.needsReviewCount} tekrar
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Subject Header + Filters + Add Topic */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold text-stone-900">
                {getSubjectLabelForPeriod(selectedSubject, period)}
              </h2>
              <Badge variant="teal">%{currentSummary.progressPercent} İlerleme</Badge>
              {selectedSubject === "MAT" ? (
                <Badge variant="indigo">3 Aşamalı Matematik Ustalığı</Badge>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-stone-600">
              {currentSummary.masteredTopics} tamamlandı ·{" "}
              {currentSummary.inProgressTopics} çalışılıyor ·{" "}
              {currentSummary.notStartedTopics} başlanmadı
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOnlyReview((v) => !v)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer",
                showOnlyReview
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100",
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Tekrar Gerekli ({currentSummary.needsReviewCount})</span>
            </button>

            {isCoach ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  if (!newTheme && themeGroups[0]) {
                    setNewTheme(themeGroups[0].themeTitle);
                  }
                  setShowAddForm((v) => !v);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Konu Ekle</span>
              </Button>
            ) : null}
          </div>
        </div>

        {isCoach && showAddForm ? (
          <form
            onSubmit={handleAddTopic}
            className="mt-4 grid gap-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 sm:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Tema / Ünite Adı
              </label>
              <input
                type="text"
                required
                placeholder="Örn: Sayılar ve Nicelikler"
                value={newTheme}
                onChange={(e) => setNewTheme(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Konu Başlığı
              </label>
              <input
                type="text"
                required
                placeholder="Yeni konu başlığı"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
            </div>
            <div className="flex items-end gap-2">
              <Button type="submit" size="sm" disabled={addingTopic}>
                {addingTopic ? "Ekleniyor..." : "Ekle"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setShowAddForm(false)}
              >
                Vazgeç
              </Button>
            </div>
          </form>
        ) : null}
      </Card>

      {/* Theme Groups & Topics */}
      {themeGroups.length === 0 ? (
        <Card className="py-10 text-center text-sm text-stone-500">
          {showOnlyReview
            ? "Bu derste tekrar işaretli konu bulunmuyor."
            : "Bu derste henüz konu bulunmuyor."}
        </Card>
      ) : (
        <div className="space-y-5">
          {themeGroups.map((group) => (
            <section key={group.themeTitle} className="space-y-2.5">
              <h3 className="px-1 text-xs font-extrabold tracking-wider text-stone-500 uppercase">
                {group.themeTitle}
              </h3>

              <div className="space-y-2.5">
                {group.items.map((topic) => {
                  const isMath = topic.subjectCode === "MAT";
                  const coachNoteValue = hasCoachNoteField(topic)
                    ? topic.coachNote
                    : null;
                  const isEditing = editingTopicId === topic.id;
                  const isNoteOpen = openNoteTopicId === topic.id;

                  return (
                    <div
                      key={topic.id}
                      className={cn(
                        "rounded-2xl border bg-white p-4 shadow-2xs transition-colors",
                        topic.needsReview
                          ? "border-amber-300 bg-amber-50/20"
                          : topic.status === "mastered"
                            ? "border-emerald-200/90"
                            : "border-stone-200/80",
                      )}
                    >
                      {isEditing && isCoach ? (
                        <form
                          onSubmit={(e) => handleEditTopicSave(e, topic.id)}
                          className="grid gap-2.5 sm:grid-cols-4"
                        >
                          <input
                            type="text"
                            required
                            value={editTheme}
                            onChange={(e) => setEditTheme(e.target.value)}
                            className="h-9 rounded-lg border border-stone-300 px-2.5 text-xs"
                            placeholder="Tema"
                          />
                          <input
                            type="text"
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="h-9 rounded-lg border border-stone-300 px-2.5 text-xs sm:col-span-2"
                            placeholder="Konu başlığı"
                          />
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={999}
                              value={editOrder}
                              onChange={(e) => setEditOrder(Number(e.target.value))}
                              className="h-9 w-16 rounded-lg border border-stone-300 px-2 text-xs"
                            />
                            <Button type="submit" size="sm">
                              Kaydet
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingTopicId(null)}
                            >
                              İptal
                            </Button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-stone-900">
                                {topic.title}
                              </p>
                              {topic.status === "mastered" ? (
                                <Badge variant="emerald">
                                  <BookmarkCheck className="h-3 w-3" />
                                  <span>Tamamlandı</span>
                                </Badge>
                              ) : null}
                              {topic.needsReview ? (
                                <Badge variant="amber">Birlikte Tekrar Bakalım</Badge>
                              ) : null}
                            </div>

                            {isCoach && coachNoteValue && !isNoteOpen ? (
                              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-stone-600">
                                <Lock className="h-3 w-3 shrink-0 text-teal-700" />
                                <span className="italic">{coachNoteValue}</span>
                              </p>
                            ) : null}
                          </div>

                          {/* Controls: 3-stage Math Mastery or General Status */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isMath ? (
                              <>
                                {(
                                  [
                                    {
                                      key: "conceptLearned",
                                      label: "1 · Konu",
                                      active: topic.conceptLearned,
                                    },
                                    {
                                      key: "basicSolved",
                                      label: "2 · Klasik",
                                      active: topic.basicSolved,
                                    },
                                    {
                                      key: "newGenSolved",
                                      label: "3 · Yeni Nesil",
                                      active: topic.newGenSolved,
                                      sparkle: true,
                                    },
                                  ] as const
                                ).map((step) => (
                                  <button
                                    key={step.key}
                                    type="button"
                                    disabled={!isCoach}
                                    onClick={() => handleMathToggle(topic, step.key)}
                                    className={cn(
                                      "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-all",
                                      isCoach ? "cursor-pointer" : "cursor-default",
                                      step.active
                                        ? "border-teal-600 bg-teal-600 text-white shadow-2xs"
                                        : "border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300",
                                    )}
                                  >
                                    {step.active ? (
                                      <Check className="h-3.5 w-3.5" />
                                    ) : "sparkle" in step && step.sparkle ? (
                                      <Sparkles className="h-3 w-3 text-amber-600" />
                                    ) : null}
                                    <span>{step.label}</span>
                                  </button>
                                ))}
                              </>
                            ) : isCoach ? (
                              <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-0.5">
                                {TOPIC_STATUSES.map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => handleStatusChange(topic, st)}
                                    className={cn(
                                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                                      topic.status === st
                                        ? st === "mastered"
                                          ? "bg-emerald-600 text-white"
                                          : st === "in_progress"
                                            ? "bg-teal-700 text-white"
                                            : "bg-white text-stone-900 shadow-2xs"
                                        : "text-stone-600 hover:text-stone-900",
                                    )}
                                  >
                                    {TOPIC_STATUS_LABELS[st]}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <Badge
                                variant={
                                  topic.status === "mastered"
                                    ? "emerald"
                                    : topic.status === "in_progress"
                                      ? "teal"
                                      : "stone"
                                }
                              >
                                {TOPIC_STATUS_LABELS[topic.status]}
                              </Badge>
                            )}

                            {/* Coach-only Review Flag, Private Coach Note & Topic Edit */}
                            {isCoach ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleNeedsReview(topic)}
                                  title="Tekrar Gerekli İşaretle"
                                  className={cn(
                                    "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                                    topic.needsReview
                                      ? "border-amber-400 bg-amber-100 text-amber-900"
                                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
                                  )}
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span className="hidden sm:inline">Tekrar</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isNoteOpen) {
                                      setOpenNoteTopicId(null);
                                    } else {
                                      setNoteDrafts((prev) => ({
                                        ...prev,
                                        [topic.id]: coachNoteValue ?? "",
                                      }));
                                      setOpenNoteTopicId(topic.id);
                                    }
                                  }}
                                  title="Yalnızca Babaya Özel Not"
                                  className={cn(
                                    "inline-flex h-8 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                                    coachNoteValue
                                      ? "border-teal-300 bg-teal-50 text-teal-900"
                                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
                                  )}
                                >
                                  <Lock className="h-3 w-3" />
                                  <span>Not</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditTheme(topic.themeTitle);
                                    setEditTitle(topic.title);
                                    setEditOrder(topic.sortOrder);
                                    setEditingTopicId(topic.id);
                                  }}
                                  title="Konuyu Düzenle"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-500 hover:bg-stone-50 hover:text-stone-800 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : null}
                          </div>
                        </div>
                      )}

                      {isCoach && isNoteOpen ? (
                        <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                            <Lock className="h-3 w-3" />
                            <span>
                              Özel Baba Notu (Öğrenci ve İzleyici ekranlarında görünmez)
                            </span>
                          </label>
                          <textarea
                            rows={2}
                            value={noteDrafts[topic.id] ?? ""}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [topic.id]: e.target.value,
                              }))
                            }
                            placeholder="Örn: Negatif üslerde parantez işaretine haftaya tekrar bakalım..."
                            className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-xs text-stone-900 focus:border-teal-600 focus:outline-none"
                          />
                          <div className="mt-2 flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setOpenNoteTopicId(null)}
                            >
                              Kapat
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={savingNoteId === topic.id}
                              onClick={() => handleSaveCoachNote(topic)}
                            >
                              {savingNoteId === topic.id
                                ? "Kaydediliyor..."
                                : "Notu Kaydet"}
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
