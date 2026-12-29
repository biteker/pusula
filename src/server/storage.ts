import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { assertPermission, type UserRole } from "@/domain/rbac/permissions";
import { getIstanbulDateString } from "@/domain/time/istanbul";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export class StorageValidationError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "StorageValidationError";
    this.statusCode = statusCode;
  }
}

export interface DetectedImageType {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
}

/**
 * Inspects file magic bytes instead of trusting client filename or Content-Type.
 * Only WebP, JPEG, and PNG are accepted (SPEC.md §5.2).
 */
export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array,
): DetectedImageType | null {
  if (bytes.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // WebP: "RIFF" (52 49 46 46) at 0..3 and "WEBP" (57 45 42 50) at 8..11
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  return null;
}

export function getUploadRootDir(overrideDir?: string): string {
  const configured = overrideDir ?? process.env.UPLOAD_DIR ?? "./data/uploads";
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
}

export async function saveUploadedQuestionImage(
  actor: { id: string; role: UserRole },
  bytes: Uint8Array,
  options: { uploadRootDir?: string; now?: Date } = {},
): Promise<{ relativePath: string; mime: string; sizeBytes: number }> {
  assertPermission(actor.role, "questions:create");

  if (bytes.byteLength === 0) {
    throw new StorageValidationError("Boş dosya yüklenemez.", 400);
  }
  if (bytes.byteLength > MAX_UPLOAD_BYTES) {
    throw new StorageValidationError(
      " Görsel boyutu 5 MB sınırını aşıyor.",
      413,
    );
  }

  const detected = detectImageMimeFromMagicBytes(bytes);
  if (!detected) {
    throw new StorageValidationError(
      "Yalnızca geçerli JPEG, PNG veya WebP görselleri kabul edilir.",
      415,
    );
  }

  const rootDir = getUploadRootDir(options.uploadRootDir);
  const yearMonth = getIstanbulDateString(options.now).slice(0, 7); // YYYY-MM
  const fileName = `${randomUUID()}.${detected.ext}`;
  const relativePath = `questions/${yearMonth}/${fileName}`;
  const absoluteTarget = path.resolve(/*turbopackIgnore: true*/ rootDir, relativePath);

  if (!absoluteTarget.startsWith(rootDir + path.sep)) {
    throw new StorageValidationError("Geçersiz dosya hedef yolu.", 400);
  }

  await fs.mkdir(path.dirname(absoluteTarget), { recursive: true });
  await fs.writeFile(absoluteTarget, bytes);

  return {
    relativePath,
    mime: detected.mime,
    sizeBytes: bytes.byteLength,
  };
}

export async function readStoredUploadFile(
  actor: { id: string; role: UserRole },
  pathSegments: readonly string[],
  options: { uploadRootDir?: string } = {},
): Promise<{ buffer: Buffer; contentType: string }> {
  assertPermission(actor.role, "questions:read");

  if (pathSegments.length === 0) {
    throw new StorageValidationError("Dosya yolu belirtilmedi.", 400);
  }

  for (const seg of pathSegments) {
    if (
      !seg ||
      seg === "." ||
      seg === ".." ||
      seg.includes("..") ||
      seg.includes("/") ||
      seg.includes("\\") ||
      seg.includes("\0")
    ) {
      throw new StorageValidationError("Geçersiz dosya yolu.", 400);
    }
  }

  const rootDir = getUploadRootDir(options.uploadRootDir);
  const absoluteTarget = path.resolve(/*turbopackIgnore: true*/ rootDir, ...pathSegments);

  if (!absoluteTarget.startsWith(rootDir + path.sep)) {
    throw new StorageValidationError("Yetkisiz dosya yolu erişimi.", 400);
  }

  let buffer: Buffer;
  try {
    buffer = await fs.readFile(absoluteTarget);
  } catch {
    throw new StorageValidationError("Görsel bulunamadı.", 404);
  }

  const detected = detectImageMimeFromMagicBytes(buffer);
  if (!detected) {
    throw new StorageValidationError("Desteklenmeyen dosya içeriği.", 415);
  }

  return {
    buffer,
    contentType: detected.mime,
  };
}
