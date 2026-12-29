"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRightCircle,
  Clock,
  Lock,
  NotebookPen,
  Plus,
  Trash2,
} from "lucide-react";
import { formatTurkishDayLabel } from "@/domain/time/istanbul";
import {
  SUBJECT_CODES,
  SUBJECT_DEFINITIONS,
  type SubjectCode,
} from "@/domain/curriculum/subjects";
import {
  SESSION_TYPE_LABELS,
  SESSION_TYPES,
  type SessionType,
} from "@/domain/planning/weekly-stats";
import type { UserRole } from "@/domain/rbac/permissions";
import type { TopicViewDTO } from "@/server/services/curriculum-service";
import type {
  CoachCoachingSessionDTO,
  CoachingSessionViewDTO,
} from "@/server/services/coaching-service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  createCoachingSessionAction,
  deleteCoachingSessionAction,
} from "./actions";

function hasPrivateNote(
  session: CoachingSessionViewDTO,
): session is CoachCoachingSessionDTO {
  return "coachPrivateNote" in session;
}

export function SessionsBoard({
  actorRole,
  todayIso,
  sessions,
  topics,
}: {
  actorRole: UserRole;
  todayIso: string;
  sessions: CoachingSessionViewDTO[];
  topics: TopicViewDTO[];
}) {
  const router = useRouter();
  const isCoach = actorRole === "coach";

  const [showForm, setShowForm] = React.useState(false);
  const [sessionDate, setSessionDate] = React.useState(todayIso);
  const [sessionType, setSessionType] = React.useState<SessionType>("math_lesson");
  const [subjectCode, setSubjectCode] = React.useState<SubjectCode>("MAT");
  const [topicId, setTopicId] = React.useState<string>("");
  const [durationMinutes, setDurationMinutes] = React.useState<string>("50");
  const [title, setTitle] = React.useState("");
  const [sharedSummary, setSharedSummary] = React.useState("");
  const [nextStepNote, setNextStepNote] = React.useState("");
  const [coachPrivateNote, setCoachPrivateNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const filteredTopics = topics.filter((t) => t.subjectCode === subjectCode);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await createCoachingSessionAction({
      sessionDate,
      sessionType,
      subjectCode,
      topicId: topicId || null,
      durationMinutes: durationMinutes ? Number(durationMinutes) : null,
      title,
      sharedSummary: sharedSummary || null,
      nextStepNote: nextStepNote || null,
      coachPrivateNote: coachPrivateNote || null,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.message ?? "Kaydedilemedi.");
      return;
    }
    setTitle("");
    setSharedSummary("");
    setNextStepNote("");
    setCoachPrivateNote("");
    setShowForm(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Birlikte Çalışma Masası
          </h1>
          <p className="mt-0.5 text-sm text-stone-600">
            Baba–Kız Matematik derslerinin özeti ve bir sonraki dersimizin yol haritası
          </p>
        </div>

        {isCoach ? (
          <Button type="button" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" />
            <span>Yeni Ders / Seans Kaydı</span>
          </Button>
        ) : null}
      </div>

      {isCoach && showForm ? (
        <Card className="border-teal-200 bg-teal-50/30">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Tarih
                </label>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Seans Türü
                </label>
                <select
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value as SessionType)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-semibold"
                >
                  {SESSION_TYPES.map((st) => (
                    <option key={st} value={st}>
                      {SESSION_TYPE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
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
                  Süre (dakika)
                </label>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Ders Başlığı
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Rasyonel Sayılarda Çok Adımlı İşlemler"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  İşlenen Konu (opsiyonel)
                </label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                >
                  <option value="">— Konu seçin —</option>
                  {filteredTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Aileye Açık Ders Özeti (Kızım ve Anne görebilir)
              </label>
              <textarea
                rows={2}
                placeholder="Örn: Bugün rasyonel sayılarda merdivenli işlemleri harika kavradık, 12 örnek soru çözdük."
                value={sharedSummary}
                onChange={(e) => setSharedSummary(e.target.value)}
                className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Bir Sonraki Ders Adımı / Hedefimiz
              </label>
              <input
                type="text"
                placeholder="Örn: Bir sonraki dersimizde yeni nesil rasyonel sayı problemlerine geçeceğiz."
                value={nextStepNote}
                onChange={(e) => setNextStepNote(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
              />
            </div>

            <div className="rounded-xl border border-teal-200 bg-white p-3">
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-teal-900">
                <Lock className="h-3.5 w-3.5" />
                <span>
                  Özel Baba Gözlem Notu (Yalnızca Baba görür — Öğrenci ve İzleyiciye
                  kapalıdır)
                </span>
              </label>
              <textarea
                rows={2}
                placeholder="Örn: Kesir çizgisi önündeki eksi işaretini paya dağıtırken acele edebiliyor; haftaya 3 soruyla kontrol et."
                value={coachPrivateNote}
                onChange={(e) => setCoachPrivateNote(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 p-2.5 text-xs"
              />
            </div>

            {error ? (
              <p className="text-xs font-semibold text-amber-800">{error}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowForm(false)}
              >
                Vazgeç
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? "Kaydediliyor..." : "Ders Kaydını Oluştur"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {sessions.length === 0 ? (
        <Card className="py-12 text-center">
          <NotebookPen className="mx-auto mb-2 h-8 w-8 text-stone-400" />
          <p className="text-sm font-semibold text-stone-700">
            Henüz birlikte çalışma kaydı eklenmemiş.
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Yapılan Baba–Kız Matematik dersleri ve koçluk sohbetleri burada birikir.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => {
            const privateNote = hasPrivateNote(session)
              ? session.coachPrivateNote
              : null;

            return (
              <Card key={session.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="teal">
                        {SUBJECT_DEFINITIONS[session.subjectCode].shortLabel}
                      </Badge>
                      <Badge variant="indigo">
                        {SESSION_TYPE_LABELS[session.sessionType]}
                      </Badge>
                      <span className="text-xs font-semibold text-stone-500">
                        {formatTurkishDayLabel(session.sessionDate, true)}
                      </span>
                      {session.durationMinutes ? (
                        <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                          <Clock className="h-3 w-3" />
                          {session.durationMinutes} dk
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-1.5 text-base font-extrabold text-stone-900">
                      {session.title}
                    </h2>
                    {session.topicTitle ? (
                      <p className="text-xs text-stone-500">
                        Konu: {session.topicTitle}
                      </p>
                    ) : null}
                  </div>

                  {isCoach ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCoachingSessionAction(session.id);
                        router.refresh();
                      }}
                      title="Kaydı Sil"
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                {session.sharedSummary ? (
                  <p className="text-sm leading-relaxed text-stone-700">
                    {session.sharedSummary}
                  </p>
                ) : null}

                {session.nextStepNote ? (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-xs text-emerald-900">
                    <ArrowRightCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div>
                      <span className="font-bold">Bir Sonraki Adım: </span>
                      <span>{session.nextStepNote}</span>
                    </div>
                  </div>
                ) : null}

                {isCoach && privateNote ? (
                  <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50/40 px-3.5 py-2.5 text-xs text-teal-950">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" />
                    <div>
                      <span className="font-bold">Özel Baba Notu: </span>
                      <span>{privateNote}</span>
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
