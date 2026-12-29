import { formatTurkishShortDate } from "@/domain/time/istanbul";
import type { MockExamDTO } from "@/server/services/exams-service";
import { Card } from "@/components/ui/card";

export function NetTrendChart({ exams }: { exams: readonly MockExamDTO[] }) {
  // Chronological order for chart (oldest -> newest)
  const generalExams = [...exams]
    .filter((e) => e.examFormat !== "BRANCH_TRIAL")
    .reverse()
    .slice(-10);

  const mathSeries = [...exams]
    .map((e) => {
      const mat = e.scores.find((s) => s.subjectCode === "MAT");
      if (!mat) return null;
      const ratioPercent = Math.max(
        0,
        Math.round((mat.net / mat.maxQuestions) * 100),
      );
      return {
        id: e.id,
        title: e.title,
        examDate: e.examDate,
        net: mat.net,
        maxQuestions: mat.maxQuestions,
        ratioPercent,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .reverse()
    .slice(-10);

  if (generalExams.length === 0 && mathSeries.length === 0) {
    return null;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {mathSeries.length > 0 ? (
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-teal-700 uppercase">
                Matematik Net Gelişimi
              </p>
              <p className="text-xs text-stone-500">
                Son {mathSeries.length} denemedeki Matematik netleri
              </p>
            </div>
            <span className="text-lg font-extrabold text-teal-800">
              Son: {mathSeries[mathSeries.length - 1].net.toFixed(2)} /{" "}
              {mathSeries[mathSeries.length - 1].maxQuestions}
            </span>
          </div>

          <SvgBarLineChart
            points={mathSeries.map((m) => ({
              label: formatTurkishShortDate(m.examDate),
              valueText: `${m.net.toFixed(1)}`,
              percent: m.ratioPercent,
            }))}
            colorClass="fill-teal-600"
          />
        </Card>
      ) : null}

      {generalExams.length > 0 ? (
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-indigo-700 uppercase">
                Genel Deneme Toplam Net
              </p>
              <p className="text-xs text-stone-500">
                7. Sınıf &amp; Genel LGS denemeleri (D − Y/3)
              </p>
            </div>
            <span className="text-lg font-extrabold text-indigo-800">
              Son: {generalExams[generalExams.length - 1].totalNet.toFixed(2)} /{" "}
              {generalExams[generalExams.length - 1].totalQuestions}
            </span>
          </div>

          <SvgBarLineChart
            points={generalExams.map((g) => ({
              label: formatTurkishShortDate(g.examDate),
              valueText: `${g.totalNet.toFixed(1)}`,
              percent: Math.max(
                0,
                Math.round((g.totalNet / g.totalQuestions) * 100),
              ),
            }))}
            colorClass="fill-indigo-600"
          />
        </Card>
      ) : null}
    </div>
  );
}

function SvgBarLineChart({
  points,
  colorClass,
}: {
  points: ReadonlyArray<{ label: string; valueText: string; percent: number }>;
  colorClass: string;
}) {
  const width = 420;
  const height = 148;
  const padX = 24;
  const topY = 22;
  const bottomY = 116;
  const chartH = bottomY - topY;
  const stepX =
    points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-36 w-full overflow-visible"
      role="img"
      aria-label="Net gelişim grafiği"
    >
      <line
        x1={padX - 8}
        y1={bottomY}
        x2={width - padX + 8}
        y2={bottomY}
        className="stroke-stone-200"
        strokeWidth={1.5}
      />
      <line
        x1={padX - 8}
        y1={topY + chartH / 2}
        x2={width - padX + 8}
        y2={topY + chartH / 2}
        className="stroke-stone-100"
        strokeDasharray="4 4"
        strokeWidth={1}
      />

      {points.map((pt, idx) => {
        const cx =
          points.length === 1 ? width / 2 : padX + idx * stepX;
        const barH = Math.max(6, (Math.min(100, pt.percent) / 100) * chartH);
        const y = bottomY - barH;
        return (
          <g key={`${pt.label}-${idx}`}>
            <rect
              x={cx - 12}
              y={y}
              width={24}
              height={barH}
              rx={6}
              className={`${colorClass} opacity-85`}
            />
            <text
              x={cx}
              y={y - 6}
              textAnchor="middle"
              className="fill-stone-800 text-[10px] font-bold"
            >
              {pt.valueText}
            </text>
            <text
              x={cx}
              y={bottomY + 16}
              textAnchor="middle"
              className="fill-stone-500 text-[9px] font-medium"
            >
              {pt.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
