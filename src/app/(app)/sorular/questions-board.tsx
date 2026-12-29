"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Maximize2,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  SUBJECT_CODES,
  SUBJECT_DEFINITIONS,
  type SubjectCode,
} from "@/domain/curriculum/subjects";
import {
  isQuestionDueForRetry,
  QUESTION_STATUS_LABELS,
  RETRY_INTERVAL_OPTIONS,
} from "@/domain/questions/lifecycle";
import { formatTurkishShortDate } from "@/domain/time/istanbul";
import type { UserRole } from "@/domain/rbac/permissions";
import type { TopicViewDTO } from "@/server/services/curriculum-service";
import type { QuestionCardDTO } from "@/server/services/questions-service";
import { ImageCaptureInput } from "@/components/questions/image-capture-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  createQuestionCardAction,
  deleteQuestionCardAction,
  recordCoachSolutionAction,
  recordStudentRetryAction,
} from "./actions";

type TabKey = "ask_dad" | "due_retry" | "scheduled_retry" | "archive";

export function QuestionsBoard({
  actorRole,
  todayIso,
  initialTab,
  cards,
  topics,
}: {
  actorRole: UserRole;
  todayIso: string;
  initialTab?: TabKey;
  cards: QuestionCardDTO[];
  topics: TopicViewDTO[];
}) {
  const router = useRouter();
  const isCoach = actorRole === "coach";
  const canCreate = actorRole === "coach" || actorRole === "student";
  const canRetry = actorRole === "coach" || actorRole === "student";

  const askDadCards = cards.filter((c) => c.status === "ask_dad");
  const dueRetryCards = cards.filter((c) => isQuestionDueForRetry(c, todayIso));
  const scheduledRetryCards = cards.filter(
    (c) => c.status === "retry_scheduled" && !isQuestionDueForRetry(c, todayIso),
  );
  const archiveCards = cards.filter(
    (c) => c.status === "solved" || c.status === "mastered",
  );

  const defaultTab: TabKey =
    initialTab ??
    (actorRole === "student" && dueRetryCards.length > 0
      ? "due_retry"
      : "ask_dad");

  const [tab, setTab] = React.useState<TabKey>(defaultTab);
  const [showUploadPanel, setShowUploadPanel] = React.useState(false);

  // New question upload form
  const [subjectCode, setSubjectCode] = React.useState<SubjectCode>("MAT");
  const [topicId, setTopicId] = React.useState<string>("");
  const [sourceLabel, setSourceLabel] = React.useState<string>("");
  const [studentNote, setStudentNote] = React.useState<string>("");
  const [questionImagePath, setQuestionImagePath] = React.useState<string | null>(
    null,
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  // Full-screen zoom lightbox
  const [lightboxCard, setLightboxCard] = React.useState<QuestionCardDTO | null>(
    null,
  );
  const [zoomed, setZoomed] = React.useState(false);

  // Coach solution drawer per card
  const [solvingCardId, setSolvingCardId] = React.useState<string | null>(null);
  const [solutionNote, setSolutionNote] = React.useState<string>("");
  const [solutionImagePath, setSolutionImagePath] = React.useState<string | null>(
    null,
  );
  const [retryDays, setRetryDays] = React.useState<number>(7);
  const [savingSolution, setSavingSolution] = React.useState(false);

  // Hidden-by-default hint toggle for due Yanlış Defteri cards
  const [revealedHints, setRevealedHints] = React.useState<Record<string, boolean>>(
    {},
  );

  const subjectTopics = topics.filter((t) => t.subjectCode === subjectCode);

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!questionImagePath) {
      setCreateError("Lütfen önce sorunun fotoğrafını çekin veya galeriden seçin.");
      return;
    }
    setSubmitting(true);
    setCreateError(null);
    const res = await createQuestionCardAction({
      subjectCode,
      topicId: topicId || null,
      sourceLabel: sourceLabel || null,
      studentNote: studentNote || null,
      questionImagePath,
    });
    setSubmitting(false);
    if (!res.ok) {
      setCreateError(res.message ?? "Soru gönderilemedi.");
      return;
    }
    setQuestionImagePath(null);
    setStudentNote("");
    setSourceLabel("");
    setShowUploadPanel(false);
    setTab("ask_dad");
    router.refresh();
  }

  async function handleSaveCoachSolution(
    e: React.FormEvent,
    cardId: string,
  ) {
    e.preventDefault();
    setSavingSolution(true);
    const res = await recordCoachSolutionAction({
      questionCardId: cardId,
      solutionNote: solutionNote || null,
      solutionImagePath,
      retryAfterDays: retryDays > 0 ? retryDays : null,
    });
    setSavingSolution(false);
    if (res.ok) {
      setSolvingCardId(null);
      setSolutionNote("");
      setSolutionImagePath(null);
      router.refresh();
    }
  }

  const displayedCards =
    tab === "ask_dad"
      ? askDadCards
      : tab === "due_retry"
        ? dueRetryCards
        : tab === "scheduled_retry"
          ? scheduledRetryCards
          : archiveCards;

  return (
    <div className="space-y-6">
      {/* Header + Quick Camera Action */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Babama Soracağım &amp; Yanlış Defteri
          </h1>
          <p className="mt-0.5 text-sm text-stone-600">
            Takıldığın sorunun fotoğrafını gönder, birlikte çözelim ve aralıklı
            tekrarla kalıcı hale getirelim.
          </p>
        </div>

        {canCreate ? (
          <Button
            type="button"
            variant="amber"
            onClick={() => setShowUploadPanel((v) => !v)}
          >
            <Camera className="h-4.5 w-4.5" />
            <span>{showUploadPanel ? "Formu Kapat" : "Kamerayla Soru Ekle"}</span>
          </Button>
        ) : null}
      </div>

      {/* Fast Camera Upload Card */}
      {canCreate && showUploadPanel ? (
        <Card className="border-amber-300 bg-amber-50/30">
          <form onSubmit={handleCreateQuestion} className="space-y-4">
            <ImageCaptureInput
              value={questionImagePath}
              onChange={setQuestionImagePath}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Ders
                </label>
                <select
                  value={subjectCode}
                  onChange={(e) => {
                    setSubjectCode(e.target.value as SubjectCode);
                    setTopicId("");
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
                  Konu (opsiyonel)
                </label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                >
                  <option value="">— Konu seçin —</option>
                  {subjectTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Kaynak / Sayfa (opsiyonel)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Fenomen s.84 Soru 7"
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Nerede Takıldın? (opsiyonel kısa not)
              </label>
              <input
                type="text"
                placeholder="Örn: Denklemde yüzdeleri birleştiremedim"
                value={studentNote}
                onChange={(e) => setStudentNote(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
              />
            </div>

            {createError ? (
              <p className="text-xs font-semibold text-amber-800">{createError}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowUploadPanel(false)}
              >
                Vazgeç
              </Button>
              <Button type="submit" variant="amber" disabled={submitting}>
                {submitting ? "Gönderiliyor..." : "Babama Soracağım Kutusuna Gönder"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            {
              key: "ask_dad",
              label: "Babama Soracağım",
              count: askDadCards.length,
              accent: "amber",
            },
            {
              key: "due_retry",
              label: "Bugün Tekrar Dene",
              count: dueRetryCards.length,
              accent: "teal",
            },
            {
              key: "scheduled_retry",
              label: "Yanlış Defteri (Planlı)",
              count: scheduledRetryCards.length,
              accent: "indigo",
            },
            {
              key: "archive",
              label: "Çözülen & Pekişen",
              count: archiveCards.length,
              accent: "emerald",
            },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all cursor-pointer",
                active
                  ? "border-teal-600 bg-teal-50/80 text-teal-950 ring-2 ring-teal-600/20"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50",
              )}
            >
              <span className="text-xs font-bold">{item.label}</span>
              <Badge variant={item.accent}>{item.count}</Badge>
            </button>
          );
        })}
      </div>

      {/* Question Cards Grid */}
      {displayedCards.length === 0 ? (
        <Card className="py-12 text-center">
          <HelpCircle className="mx-auto mb-2 h-8 w-8 text-stone-400" />
          <p className="text-sm font-semibold text-stone-700">
            Bu sekmede henüz soru bulunmuyor.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayedCards.map((card) => {
            const isDue = isQuestionDueForRetry(card, todayIso);
            const isSolvingThis = solvingCardId === card.id;
            const hintVisible =
              !isDue || actorRole === "coach" || Boolean(revealedHints[card.id]);

            return (
              <Card key={card.id} className="flex flex-col justify-between gap-3 p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="teal">
                        {SUBJECT_DEFINITIONS[card.subjectCode].shortLabel}
                      </Badge>
                      <Badge
                        variant={
                          card.status === "ask_dad"
                            ? "amber"
                            : card.status === "mastered"
                              ? "emerald"
                              : "indigo"
                        }
                      >
                        {QUESTION_STATUS_LABELS[card.status]}
                      </Badge>
                      {card.nextReviewDate ? (
                        <Badge variant={isDue ? "amber" : "stone"}>
                          {isDue
                            ? "Tekrar Günü Geldi!"
                            : `Tekrar: ${formatTurkishShortDate(card.nextReviewDate)}`}
                        </Badge>
                      ) : null}
                    </div>

                    {isCoach ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteQuestionCardAction(card.id);
                          router.refresh();
                        }}
                        title="Soruyu Sil"
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>

                  {/* Clickable Thumbnail -> Fullscreen Zoomable Desk Modal */}
                  <button
                    type="button"
                    onClick={() => {
                      setZoomed(false);
                      setLightboxCard(card);
                    }}
                    className="group relative block w-full overflow-hidden rounded-2xl border border-stone-200 bg-stone-100 cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/uploads/${card.questionImagePath}`}
                      alt="Soru görseli"
                      className="h-56 w-full object-contain transition-transform group-hover:scale-[1.01]"
                    />
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-xl bg-stone-900/75 px-2.5 py-1 text-[11px] font-semibold text-white">
                      <Maximize2 className="h-3 w-3" />
                      Büyüt
                    </span>
                  </button>

                  <div className="space-y-1">
                    {card.topicTitle ? (
                      <p className="text-xs font-bold text-stone-800">
                        Konu: {card.topicTitle}
                      </p>
                    ) : null}
                    {card.sourceLabel ? (
                      <p className="text-xs text-stone-500">
                        Kaynak: {card.sourceLabel}
                      </p>
                    ) : null}
                    {card.studentNote ? (
                      <p className="rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                        <strong>Öğrenci Notu:</strong> {card.studentNote}
                      </p>
                    ) : null}
                  </div>

                  {/* Solution Hint & Paper Solution Photo (Hidden by default on due retry cards for student!) */}
                  {card.solutionNote || card.solutionImagePath ? (
                    <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3">
                      {!hintVisible ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [card.id]: true,
                            }))
                          }
                          className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-bold text-teal-800 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Önce Kendi Başına Dene · İpucunu Göster</span>
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-teal-900">
                              Çözüm Püf Noktası
                            </span>
                            {isDue && actorRole !== "coach" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedHints((prev) => ({
                                    ...prev,
                                    [card.id]: false,
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 cursor-pointer"
                              >
                                <EyeOff className="h-3 w-3" />
                                Gizle
                              </button>
                            ) : null}
                          </div>
                          {card.solutionNote ? (
                            <p className="text-xs leading-relaxed text-stone-800">
                              {card.solutionNote}
                            </p>
                          ) : null}
                          {card.solutionImagePath ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={`/api/uploads/${card.solutionImagePath}`}
                              alt="Kağıt çözüm fotoğrafı"
                              className="max-h-44 w-full rounded-xl border border-teal-200 bg-white object-contain"
                            />
                          ) : null}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Role Actions */}
                <div className="space-y-2.5 border-t border-stone-100 pt-3">
                  {/* Student/Coach Due Retry Card Actions */}
                  {canRetry && isDue ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        onClick={async () => {
                          await recordStudentRetryAction({
                            questionCardId: card.id,
                            succeededAlone: true,
                          });
                          router.refresh();
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Tek Başına Çözdüm!</span>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await recordStudentRetryAction({
                            questionCardId: card.id,
                            succeededAlone: false,
                          });
                          router.refresh();
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Yine Takıldım</span>
                      </Button>
                    </div>
                  ) : null}

                  {/* Coach "Birlikte Çözdük & Yanlış Defteri Planla" Trigger */}
                  {isCoach ? (
                    <div>
                      <Button
                        type="button"
                        size="sm"
                        variant={card.status === "ask_dad" ? "default" : "secondary"}
                        className="w-full"
                        onClick={() => {
                          if (isSolvingThis) {
                            setSolvingCardId(null);
                          } else {
                            setSolutionNote(card.solutionNote ?? "");
                            setSolutionImagePath(card.solutionImagePath);
                            setRetryDays(7);
                            setSolvingCardId(card.id);
                          }
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {card.status === "ask_dad"
                            ? "Birlikte Çözdük & Yanlış Defteri Planla"
                            : "Çözümü / Tekrar Tarihini Düzenle"}
                        </span>
                      </Button>

                      {isSolvingThis ? (
                        <form
                          onSubmit={(e) => handleSaveCoachSolution(e, card.id)}
                          className="mt-3 space-y-3 rounded-2xl border border-teal-200 bg-teal-50/40 p-3.5"
                        >
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-700">
                              Çözüm İpucu / Püf Noktası
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Örn: Oranları tek bilinmeyen (k) cinsinden yazınca denklem hemen çıkıyor."
                              value={solutionNote}
                              onChange={(e) => setSolutionNote(e.target.value)}
                              className="w-full rounded-xl border border-stone-300 bg-white p-2.5 text-xs"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-stone-700">
                              Kağıttaki Çözüm Fotoğrafı (opsiyonel)
                            </label>
                            <ImageCaptureInput
                              compact
                              cameraLabel="Çözümü Çek"
                              galleryLabel="Galeriden"
                              value={solutionImagePath}
                              onChange={setSolutionImagePath}
                            />
                          </div>

                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-stone-700">
                              Yanlış Defterinde Ne Zaman Tekrar Soralım?
                            </label>
                            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                              <button
                                type="button"
                                onClick={() => setRetryDays(0)}
                                className={cn(
                                  "rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer",
                                  retryDays === 0
                                    ? "border-teal-600 bg-teal-700 text-white"
                                    : "border-stone-200 bg-white text-stone-700",
                                )}
                              >
                                Sadece Çözdük
                              </button>
                              {RETRY_INTERVAL_OPTIONS.map((days) => (
                                <button
                                  key={days}
                                  type="button"
                                  onClick={() => setRetryDays(days)}
                                  className={cn(
                                    "rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer",
                                    retryDays === days
                                      ? "border-teal-600 bg-teal-700 text-white"
                                      : "border-stone-200 bg-white text-stone-700",
                                  )}
                                >
                                  {days} Gün Sonra
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setSolvingCardId(null)}
                            >
                              Kapat
                            </Button>
                            <Button type="submit" size="sm" disabled={savingSolution}>
                              {savingSolution ? "Kaydediliyor..." : "Kaydet"}
                            </Button>
                          </div>
                        </form>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Fullscreen Zoomable Desk Review Lightbox */}
      {lightboxCard ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col bg-stone-950/92 p-4 text-white"
        >
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between pb-3">
            <div>
              <p className="text-sm font-bold">
                {SUBJECT_DEFINITIONS[lightboxCard.subjectCode].shortLabel}
                {lightboxCard.topicTitle ? ` · ${lightboxCard.topicTitle}` : ""}
              </p>
              {lightboxCard.studentNote ? (
                <p className="text-xs text-amber-200">
                  {lightboxCard.studentNote}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/15 px-3 text-xs font-semibold hover:bg-white/25 cursor-pointer"
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4" />
                    <span>Küçült</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4" />
                    <span>Yakınlaştır</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLightboxCard(null)}
                aria-label="Kapat"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/uploads/${lightboxCard.questionImagePath}`}
              alt="Tam ekran soru inceleme"
              onClick={() => setZoomed((z) => !z)}
              className={cn(
                "rounded-xl bg-white transition-transform cursor-zoom-in",
                zoomed
                  ? "max-w-none scale-150 cursor-zoom-out"
                  : "max-h-[82dvh] max-w-full object-contain",
              )}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
