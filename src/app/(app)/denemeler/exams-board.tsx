"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Pencil,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import {
  SUBJECT_CODES,
  SUBJECT_DEFINITIONS,
  type SubjectCode,
} from "@/domain/curriculum/subjects";
import {
  buildBranchTemplate,
  EXAM_FORMAT_LABELS,
  GRADE7_75_TEMPLATE,
  LGS_90_TEMPLATE,
  MISTAKE_REASON_LABELS,
  MISTAKE_REASONS,
  round2,
  type ExamFormat,
  type MistakeRadarSummary,
  type MistakeReason,
  type SubjectScoreInput,
} from "@/domain/exams/net-engine";
import { canModifyMockExam, type UserRole } from "@/domain/rbac/permissions";
import { formatTurkishDayLabel } from "@/domain/time/istanbul";
import type { StudyPeriod } from "@/domain/validation/settings";
import type { TopicViewDTO } from "@/server/services/curriculum-service";
import type { MockExamDTO } from "@/server/services/exams-service";
import { NetTrendChart } from "@/components/exams/net-trend-chart";
import { MathMistakeRadarCard } from "@/components/exams/math-mistake-radar-card";
import { ImageCaptureInput } from "@/components/questions/image-capture-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  addExamMistakeAction,
  createMockExamAction,
  deleteExamMistakeAction,
  deleteMockExamAction,
  updateMockExamAction,
} from "./actions";

export function ExamsBoard({
  actor,
  activePeriod,
  todayIso,
  exams,
  mathRadar,
  topics,
}: {
  actor: { id: string; role: UserRole };
  activePeriod: StudyPeriod;
  todayIso: string;
  exams: MockExamDTO[];
  mathRadar: MistakeRadarSummary;
  topics: TopicViewDTO[];
}) {
  const router = useRouter();
  const canCreate = actor.role === "coach" || actor.role === "student";

  const [showForm, setShowForm] = React.useState(false);
  const [editingExamId, setEditingExamId] = React.useState<string | null>(null);
  const [examFormat, setExamFormat] = React.useState<ExamFormat>(
    activePeriod === "GRADE_8_LGS" ? "FULL_LGS" : "GRADE7_TRIAL",
  );
  const [title, setTitle] = React.useState("");
  const [examDate, setExamDate] = React.useState(todayIso);
  const [sharedNote, setSharedNote] = React.useState("");
  const [scoreRows, setScoreRows] = React.useState<SubjectScoreInput[]>(() =>
    activePeriod === "GRADE_8_LGS"
      ? LGS_90_TEMPLATE.map((s) => ({ ...s }))
      : GRADE7_75_TEMPLATE.map((s) => ({ ...s })),
  );
  const [savingExam, setSavingExam] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  // Mistake tagging drawer state per exam
  const [taggingExamId, setTaggingExamId] = React.useState<string | null>(null);
  const [mistakeSubject, setMistakeSubject] = React.useState<SubjectCode>("MAT");
  const [mistakeTopicId, setMistakeTopicId] = React.useState<string>("");
  const [mistakeReason, setMistakeReason] =
    React.useState<MistakeReason>("reasoning_new_gen");
  const [mistakeCount, setMistakeCount] = React.useState<number>(1);
  const [mistakeNote, setMistakeNote] = React.useState<string>("");
  const [mistakePhotoPath, setMistakePhotoPath] = React.useState<string | null>(
    null,
  );
  const [savingMistake, setSavingMistake] = React.useState(false);

  function applyPreset(
    preset: "GRADE7_75" | "GRADE7_90" | "FULL_LGS" | "MAT_BRANCH_20" | "MAT_BRANCH_15",
  ) {
    setFormError(null);
    if (preset === "GRADE7_75") {
      setExamFormat("GRADE7_TRIAL");
      setScoreRows(GRADE7_75_TEMPLATE.map((s) => ({ ...s })));
    } else if (preset === "GRADE7_90") {
      setExamFormat("GRADE7_TRIAL");
      setScoreRows(LGS_90_TEMPLATE.map((s) => ({ ...s })));
    } else if (preset === "FULL_LGS") {
      setExamFormat("FULL_LGS");
      setScoreRows(LGS_90_TEMPLATE.map((s) => ({ ...s })));
    } else if (preset === "MAT_BRANCH_20") {
      setExamFormat("BRANCH_TRIAL");
      setScoreRows(buildBranchTemplate("MAT", 20));
    } else if (preset === "MAT_BRANCH_15") {
      setExamFormat("BRANCH_TRIAL");
      setScoreRows(buildBranchTemplate("MAT", 15));
    }
  }

  function startEditExam(exam: MockExamDTO) {
    setEditingExamId(exam.id);
    setExamFormat(exam.examFormat);
    setTitle(exam.title);
    setExamDate(exam.examDate);
    setSharedNote(exam.sharedNote ?? "");
    setScoreRows(
      exam.scores.map((s) => ({
        subjectCode: s.subjectCode,
        maxQuestions: s.maxQuestions,
        correct: s.correct,
        wrong: s.wrong,
      })),
    );
    setFormError(null);
    setShowForm(true);
  }

  function updateRow(
    index: number,
    patch: Partial<SubjectScoreInput>,
  ) {
    setScoreRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  const liveTotalQuestions = scoreRows.reduce((s, r) => s + r.maxQuestions, 0);
  const liveTotalCorrect = scoreRows.reduce((s, r) => s + r.correct, 0);
  const liveTotalWrong = scoreRows.reduce((s, r) => s + r.wrong, 0);
  const liveTotalNet = round2(liveTotalCorrect - liveTotalWrong / 3);

  async function handleSaveExam(e: React.FormEvent) {
    e.preventDefault();
    setSavingExam(true);
    setFormError(null);

    const payload = {
      period: activePeriod,
      examFormat,
      title,
      examDate,
      sharedNote: sharedNote || null,
      scores: scoreRows,
    };

    const res = editingExamId
      ? await updateMockExamAction({ ...payload, examId: editingExamId })
      : await createMockExamAction(payload);

    setSavingExam(false);
    if (!res.ok) {
      setFormError(res.message ?? "Deneme kaydedilemedi.");
      return;
    }

    setEditingExamId(null);
    setTitle("");
    setSharedNote("");
    setShowForm(false);
    router.refresh();
  }

  async function handleAddMistake(e: React.FormEvent, examId: string) {
    e.preventDefault();
    setSavingMistake(true);
    const res = await addExamMistakeAction({
      mockExamId: examId,
      subjectCode: mistakeSubject,
      topicId: mistakeTopicId || null,
      mistakeReason,
      questionCount: mistakeCount,
      note: mistakeNote || null,
      questionImagePath: mistakePhotoPath,
    });
    setSavingMistake(false);
    if (res.ok) {
      setMistakeNote("");
      setMistakePhotoPath(null);
      setMistakeCount(1);
      router.refresh();
    }
  }

  const mistakeFilteredTopics = topics.filter(
    (t) => t.subjectCode === mistakeSubject,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
            Denemeler &amp; Matematik Hata Radarı
          </h1>
          <p className="mt-0.5 text-sm text-stone-600">
            7. Sınıf kurumsal, 90 soruluk Genel LGS ve Matematik Branş denemeleri
            (Net = D − Y/3)
          </p>
        </div>

        {canCreate ? (
          <Button
            type="button"
            onClick={() => {
              setEditingExamId(null);
              setShowForm((v) => !v);
            }}
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? "Formu Kapat" : "Yeni Deneme Ekle"}</span>
          </Button>
        ) : null}
      </div>

      {/* Add / Edit Exam Form */}
      {canCreate && showForm ? (
        <Card className="border-teal-200 bg-teal-50/30">
          <form onSubmit={handleSaveExam} className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-stone-700">
                Hızlı Şablon:
              </span>
              {(
                [
                  { id: "GRADE7_75", label: "7. Sınıf (75 Soru)" },
                  { id: "GRADE7_90", label: "7. Sınıf (90 Soru)" },
                  { id: "FULL_LGS", label: "Genel LGS (90 Soru)" },
                  { id: "MAT_BRANCH_20", label: "Matematik Branş (20 Soru)" },
                  { id: "MAT_BRANCH_15", label: "Matematik Branş (15 Soru)" },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-teal-400 hover:text-teal-800 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Deneme Adı
                </label>
                <input
                  type="text"
                  required
                  placeholder="Örn: Özdebir 7. Sınıf Kurumsal-2 veya Fenomen Matematik Branş-3"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs font-medium"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  Sınav Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
                />
              </div>
            </div>

            {/* Score Matrix */}
            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-100 bg-stone-50 text-[11px] font-bold text-stone-600 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Ders</th>
                    <th className="px-2 py-2.5">Soru</th>
                    <th className="px-2 py-2.5">Doğru</th>
                    <th className="px-2 py-2.5">Yanlış</th>
                    <th className="px-2 py-2.5">Boş</th>
                    <th className="px-3 py-2.5 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {scoreRows.map((row, idx) => {
                    const blank = Math.max(
                      0,
                      row.maxQuestions - row.correct - row.wrong,
                    );
                    const net = round2(row.correct - row.wrong / 3);
                    const overflow = row.correct + row.wrong > row.maxQuestions;

                    return (
                      <tr
                        key={`${row.subjectCode}-${idx}`}
                        className={cn(overflow ? "bg-amber-50" : "")}
                      >
                        <td className="px-3 py-2 font-bold text-stone-900">
                          {examFormat === "BRANCH_TRIAL" ? (
                            <select
                              value={row.subjectCode}
                              onChange={(e) =>
                                updateRow(idx, {
                                  subjectCode: e.target.value as SubjectCode,
                                })
                              }
                              className="h-8 rounded-lg border border-stone-300 bg-white px-2 text-xs font-bold"
                            >
                              {SUBJECT_CODES.map((c) => (
                                <option key={c} value={c}>
                                  {SUBJECT_DEFINITIONS[c].shortLabel}
                                </option>
                              ))}
                            </select>
                          ) : (
                            SUBJECT_DEFINITIONS[row.subjectCode].shortLabel
                          )}
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={1}
                            max={200}
                            disabled={examFormat === "FULL_LGS"}
                            value={row.maxQuestions}
                            onChange={(e) =>
                              updateRow(idx, {
                                maxQuestions: Number(e.target.value) || 1,
                              })
                            }
                            className="h-8 w-16 rounded-lg border border-stone-300 bg-stone-50 px-2 text-xs font-semibold disabled:opacity-60"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            max={row.maxQuestions}
                            value={row.correct}
                            onChange={(e) =>
                              updateRow(idx, {
                                correct: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-16 rounded-lg border border-stone-300 bg-white px-2 text-xs font-bold text-emerald-800"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            max={row.maxQuestions}
                            value={row.wrong}
                            onChange={(e) =>
                              updateRow(idx, {
                                wrong: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-8 w-16 rounded-lg border border-stone-300 bg-white px-2 text-xs font-bold text-amber-800"
                          />
                        </td>
                        <td className="px-2 py-2 text-stone-500">{blank}</td>
                        <td className="px-3 py-2 text-right font-extrabold text-teal-800">
                          {net.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-stone-200 bg-stone-50 font-extrabold text-stone-900">
                  <tr>
                    <td className="px-3 py-2.5">TOPLAM</td>
                    <td className="px-2 py-2.5">{liveTotalQuestions}</td>
                    <td className="px-2 py-2.5 text-emerald-700">
                      {liveTotalCorrect}
                    </td>
                    <td className="px-2 py-2.5 text-amber-700">
                      {liveTotalWrong}
                    </td>
                    <td className="px-2 py-2.5 text-stone-500">
                      {Math.max(
                        0,
                        liveTotalQuestions - liveTotalCorrect - liveTotalWrong,
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right text-sm text-teal-800">
                      {liveTotalNet.toFixed(2)} Net
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Deneme Değerlendirme Notu (opsiyonel)
              </label>
              <input
                type="text"
                placeholder="Örn: Matematikte ilk 15 soruda süre yönetimi çok iyiydi."
                value={sharedNote}
                onChange={(e) => setSharedNote(e.target.value)}
                className="h-10 w-full rounded-xl border border-stone-300 bg-white px-3 text-xs"
              />
            </div>

            {formError ? (
              <p className="text-xs font-semibold text-amber-800">{formError}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingExamId(null);
                  setShowForm(false);
                }}
              >
                Vazgeç
              </Button>
              <Button type="submit" size="sm" disabled={savingExam}>
                {savingExam
                  ? "Kaydediliyor..."
                  : editingExamId
                    ? "Denemeyi Güncelle"
                    : "Denemeyi Kaydet"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Net Development Charts + Math Mistake Radar */}
      <NetTrendChart exams={exams} />
      <MathMistakeRadarCard radar={mathRadar} />

      {/* Exam History Cards */}
      {exams.length === 0 ? (
        <Card className="py-12 text-center text-sm text-stone-500">
          Henüz deneme sınavı eklenmemiş.
        </Card>
      ) : (
        <div className="space-y-4">
          {exams.map((exam) => {
            const canModify = canModifyMockExam(actor, exam.enteredByUserId);
            const isTagging = taggingExamId === exam.id;

            return (
              <Card key={exam.id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="indigo">
                        {EXAM_FORMAT_LABELS[exam.examFormat]}
                      </Badge>
                      <span className="text-xs font-semibold text-stone-500">
                        {formatTurkishDayLabel(exam.examDate, true)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-extrabold text-stone-900">
                      {exam.title}
                    </h3>
                    {exam.sharedNote ? (
                      <p className="mt-0.5 text-xs text-stone-600">
                        {exam.sharedNote}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="rounded-2xl bg-teal-50 px-3.5 py-2 text-right">
                      <p className="text-lg leading-none font-extrabold text-teal-900">
                        {exam.totalNet.toFixed(2)} Net
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-teal-700">
                        {exam.totalCorrect}D · {exam.totalWrong}Y ·{" "}
                        {exam.totalBlank}B ({exam.totalQuestions} soru)
                      </p>
                    </div>

                    {canModify ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditExam(exam)}
                          title="Denemeyi Düzenle"
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-stone-800 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteMockExamAction(exam.id);
                            router.refresh();
                          }}
                          title="Denemeyi Sil"
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Subject Net Pills */}
                <div className="flex flex-wrap gap-2">
                  {exam.scores.map((s) => (
                    <div
                      key={s.id}
                      className={cn(
                        "rounded-xl border px-3 py-1.5 text-xs",
                        s.subjectCode === "MAT"
                          ? "border-teal-300 bg-teal-50/60"
                          : "border-stone-200 bg-stone-50/60",
                      )}
                    >
                      <span className="font-bold text-stone-800">
                        {SUBJECT_DEFINITIONS[s.subjectCode].shortLabel}:{" "}
                      </span>
                      <span className="font-extrabold text-teal-800">
                        {s.net.toFixed(2)} net
                      </span>
                      <span className="ml-1 text-[11px] text-stone-500">
                        ({s.correct}D/{s.wrong}Y)
                      </span>
                    </div>
                  ))}
                </div>

                {/* Tagged Mistakes */}
                {exam.mistakes.length > 0 ? (
                  <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/30 p-3">
                    <p className="text-[11px] font-bold tracking-wide text-amber-900 uppercase">
                      Neden Kaçtı? Analizleri
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {exam.mistakes.map((m) => (
                        <div
                          key={m.id}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-2.5 py-1 text-xs"
                        >
                          <span className="font-bold text-stone-900">
                            {SUBJECT_DEFINITIONS[m.subjectCode].shortLabel}
                          </span>
                          {m.topicTitle ? (
                            <span className="text-stone-600">
                              · {m.topicTitle}
                            </span>
                          ) : null}
                          <Badge variant="amber">
                            {MISTAKE_REASON_LABELS[m.mistakeReason]} (
                            {m.questionCount})
                          </Badge>
                          {m.questionCardId ? (
                            <Link
                              href="/sorular"
                              className="inline-flex items-center gap-0.5 font-semibold text-teal-700 hover:underline"
                            >
                              <Camera className="h-3 w-3" />
                              <span>Soruda</span>
                            </Link>
                          ) : null}
                          {canModify ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteExamMistakeAction(m.id);
                                router.refresh();
                              }}
                              className="text-stone-400 hover:text-stone-700 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* "Neden Kaçtı?" Tag + One-Step Photo Link to Yanlış Defteri */}
                {canModify ? (
                  <div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setTaggingExamId(isTagging ? null : exam.id)
                      }
                    >
                      <Tag className="h-3.5 w-3.5 text-amber-600" />
                      <span>
                        {isTagging
                          ? "Hata Analizini Kapat"
                          : "Neden Kaçtı? Hata Etiketi & Soru Fotoğrafı Ekle"}
                      </span>
                    </Button>

                    {isTagging ? (
                      <form
                        onSubmit={(e) => handleAddMistake(e, exam.id)}
                        className="mt-3 space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-3.5"
                      >
                        <div className="grid gap-2.5 sm:grid-cols-4">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-stone-700">
                              Ders
                            </label>
                            <select
                              value={mistakeSubject}
                              onChange={(e) => {
                                setMistakeSubject(e.target.value as SubjectCode);
                                setMistakeTopicId("");
                              }}
                              className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-semibold"
                            >
                              {SUBJECT_CODES.map((c) => (
                                <option key={c} value={c}>
                                  {SUBJECT_DEFINITIONS[c].shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[11px] font-bold text-stone-700">
                              Konu
                            </label>
                            <select
                              value={mistakeTopicId}
                              onChange={(e) => setMistakeTopicId(e.target.value)}
                              className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs"
                            >
                              <option value="">— Konu seçin —</option>
                              {mistakeFilteredTopics.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.title}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-stone-700">
                              Soru Sayısı
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={40}
                              value={mistakeCount}
                              onChange={(e) =>
                                setMistakeCount(Number(e.target.value) || 1)
                              }
                              className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-bold"
                            />
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-stone-700">
                              Neden Kaçtı?
                            </label>
                            <select
                              value={mistakeReason}
                              onChange={(e) =>
                                setMistakeReason(e.target.value as MistakeReason)
                              }
                              className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-semibold"
                            >
                              {MISTAKE_REASONS.map((r) => (
                                <option key={r} value={r}>
                                  {MISTAKE_REASON_LABELS[r]}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="mb-1 block text-[11px] font-bold text-stone-700">
                              Kısa Not (opsiyonel)
                            </label>
                            <input
                              type="text"
                              placeholder="Örn: Tablodaki birimi cm yerine m almış"
                              value={mistakeNote}
                              onChange={(e) => setMistakeNote(e.target.value)}
                              className="h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-stone-700">
                            Tek Adımda Soruyu Fotoğraflayıp Soru Kutusuna Bağla
                            (opsiyonel)
                          </label>
                          <ImageCaptureInput
                            compact
                            cameraLabel="Yanlış Soruyu Çek"
                            galleryLabel="Galeriden Seç"
                            value={mistakePhotoPath}
                            onChange={setMistakePhotoPath}
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setTaggingExamId(null)}
                          >
                            Kapat
                          </Button>
                          <Button
                            type="submit"
                            size="sm"
                            variant="amber"
                            disabled={savingMistake}
                          >
                            {savingMistake
                              ? "Ekleniyor..."
                              : "Hata Radarını Güncelle"}
                          </Button>
                        </div>
                      </form>
                    ) : null}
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
