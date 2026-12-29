import { Target } from "lucide-react";
import type { MistakeRadarSummary } from "@/domain/exams/net-engine";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function MathMistakeRadarCard({
  radar,
}: {
  radar: MistakeRadarSummary;
}) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-amber-600" />
          <div>
            <h2 className="text-base font-extrabold text-stone-900">
              Matematik Hata Radarı
            </h2>
            <p className="text-xs text-stone-500">
              Denemelerde &ldquo;Neden Kaçtı?&rdquo; etiketi eklenen Matematik soruları
            </p>
          </div>
        </div>
        <Badge variant="amber">{radar.totalTaggedMistakes} soru analizi</Badge>
      </div>

      {radar.totalTaggedMistakes === 0 ? (
        <p className="text-xs text-stone-500">
          Denemelerdeki Matematik yanlışlarına hata nedeni ekledikçe en çok net
          kaçıran nedenler ve konular burada özetlenir.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-xs font-bold tracking-wide text-stone-500 uppercase">
              Hata Nedenleri Dağılımı
            </p>
            {radar.byReason.map((item) => (
              <div key={item.reason} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-800">
                    {item.label}
                  </span>
                  <span className="font-bold text-stone-700">
                    {item.questionCount} soru (%{item.sharePercent})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${Math.max(5, item.sharePercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold tracking-wide text-stone-500 uppercase">
              Odaklanacağımız Konular
            </p>
            {radar.topTopics.length === 0 ? (
              <p className="text-xs text-stone-500">
                Konu seçilerek etiketlenmiş hata henüz yok.
              </p>
            ) : (
              <div className="space-y-2">
                {radar.topTopics.map((tp) => (
                  <div
                    key={tp.topicKey}
                    className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-amber-50/40 px-3 py-2 text-xs"
                  >
                    <span className="font-bold text-stone-900">
                      {tp.topicTitle}
                    </span>
                    <Badge variant="amber">{tp.questionCount} soru</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
