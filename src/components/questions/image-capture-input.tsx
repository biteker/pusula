"use client";

import * as React from "react";
import { Camera, CheckCircle2, ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_DIMENSION = 1600;
const QUALITY = 0.82;

async function compressImageFileInBrowser(file: File): Promise<Blob> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Görsel okunamadı."));
      el.src = bitmapUrl;
    });

    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    if (targetW > MAX_DIMENSION || targetH > MAX_DIMENSION) {
      if (targetW >= targetH) {
        targetH = Math.round((targetH * MAX_DIMENSION) / targetW);
        targetW = MAX_DIMENSION;
      } else {
        targetW = Math.round((targetW * MAX_DIMENSION) / targetH);
        targetH = MAX_DIMENSION;
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, targetW);
    canvas.height = Math.max(1, targetH);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    // Fill white background for transparent PNGs before WebP/JPEG encode
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );
    if (webpBlob && webpBlob.type === "image/webp") {
      return webpBlob;
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", QUALITY),
    );
    return jpegBlob ?? file;
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function ImageCaptureInput({
  value,
  onChange,
  cameraLabel = "Kamerayla Çek",
  galleryLabel = "Galeriden Seç",
  compact = false,
}: {
  value: string | null;
  onChange: (uploadedRelativePath: string | null) => void;
  cameraLabel?: string;
  galleryLabel?: string;
  compact?: boolean;
}) {
  const cameraRef = React.useRef<HTMLInputElement>(null);
  const galleryRef = React.useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = React.useState(false);
  const [sizeInfo, setSizeInfo] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const compressed = await compressImageFileInBrowser(file);
      const ext = compressed.type === "image/webp" ? "webp" : "jpg";
      const formData = new FormData();
      formData.append(
        "file",
        new File([compressed], `pusula-soru.${ext}`, { type: compressed.type }),
      );

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const data = (await response.json()) as {
        ok?: boolean;
        path?: string;
        sizeBytes?: number;
        message?: string;
      };

      if (!response.ok || !data.ok || !data.path) {
        setError(data.message ?? "Fotoğraf yüklenemedi.");
        setUploading(false);
        return;
      }

      const kb = Math.max(1, Math.round((data.sizeBytes ?? compressed.size) / 1024));
      setSizeInfo(`${kb} KB sıkıştırıldı`);
      onChange(data.path);
    } catch {
      setError("Fotoğraf işlenirken bir hata oluştu.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileSelected}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileSelected}
      />

      {!value ? (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraRef.current?.click()}
            className={cn(
              "flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50/70 font-bold text-amber-950 transition-colors hover:bg-amber-100/70 cursor-pointer",
              compact ? "h-11 px-3 text-xs" : "h-14 px-4 text-sm",
            )}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-5 w-5 text-amber-700" />
            )}
            <span>{uploading ? "Sıkıştırılıyor..." : cameraLabel}</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => galleryRef.current?.click()}
            className={cn(
              "flex items-center justify-center gap-2 rounded-2xl border border-stone-300 bg-white font-semibold text-stone-800 transition-colors hover:bg-stone-50 cursor-pointer",
              compact ? "h-11 px-3 text-xs" : "h-14 px-4 text-sm",
            )}
          >
            <ImagePlus className="h-4.5 w-4.5 text-teal-700" />
            <span>{galleryLabel}</span>
          </button>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl border border-emerald-300 bg-stone-50 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/uploads/${value}`}
            alt="Yüklenen soru önizlemesi"
            className="max-h-56 w-full rounded-xl object-contain"
          />
          <div className="mt-2 flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Fotoğraf hazır {sizeInfo ? `(${sizeInfo})` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setSizeInfo(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs font-semibold text-stone-600 shadow-2xs hover:bg-stone-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Değiştir
            </button>
          </div>
        </div>
      )}

      {error ? (
        <p className="text-xs font-semibold text-amber-800">{error}</p>
      ) : null}
    </div>
  );
}
