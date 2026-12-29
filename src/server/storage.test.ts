import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ForbiddenError } from "@/domain/rbac/permissions";
import {
  MAX_UPLOAD_BYTES,
  readStoredUploadFile,
  saveUploadedQuestionImage,
  StorageValidationError,
} from "./storage";

// Minimal valid WebP header bytes ("RIFF" + size + "WEBP" + "VP8 ")
const VALID_WEBP_BYTES = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x14, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56,
  0x50, 0x38, 0x20,
]);

// Minimal valid PNG magic bytes + padding
const VALID_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49,
  0x48, 0x44, 0x52,
]);

describe("Secure Local Image Storage (SPEC §5)", () => {
  let tempDir: string;
  const student = { id: "family-user-kizim", role: "student" as const };
  const viewer = { id: "family-user-anne", role: "viewer" as const };

  beforeAll(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "pusula-storage-test-"));
  });

  afterAll(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it("blocks viewer (Anne) from uploading images while allowing viewer to read stored images", async () => {
    await expect(
      saveUploadedQuestionImage(viewer, VALID_WEBP_BYTES, {
        uploadRootDir: tempDir,
      }),
    ).rejects.toThrow(ForbiddenError);

    const saved = await saveUploadedQuestionImage(student, VALID_WEBP_BYTES, {
      uploadRootDir: tempDir,
      now: new Date("2026-12-29T12:00:00Z"),
    });
    expect(saved.relativePath).toMatch(/^questions\/2026-12\/[0-9a-f-]+\.webp$/);
    expect(saved.mime).toBe("image/webp");

    const readByViewer = await readStoredUploadFile(
      viewer,
      saved.relativePath.split("/"),
      { uploadRootDir: tempDir },
    );
    expect(readByViewer.contentType).toBe("image/webp");
    expect(readByViewer.buffer.byteLength).toBe(VALID_WEBP_BYTES.byteLength);
  });

  it("rejects spoofed non-image files (SVG/HTML/EXE) via magic-byte check", async () => {
    const fakeSvg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    await expect(
      saveUploadedQuestionImage(student, fakeSvg, { uploadRootDir: tempDir }),
    ).rejects.toThrow(StorageValidationError);
  });

  it("enforces the 5 MB maximum upload size limit", async () => {
    const oversized = new Uint8Array(MAX_UPLOAD_BYTES + 1);
    oversized.set(VALID_PNG_BYTES, 0);
    await expect(
      saveUploadedQuestionImage(student, oversized, { uploadRootDir: tempDir }),
    ).rejects.toThrow(StorageValidationError);
  });

  it("blocks path traversal attempts (.. and encoded segments)", async () => {
    await expect(
      readStoredUploadFile(student, ["..", "..", "etc", "passwd"], {
        uploadRootDir: tempDir,
      }),
    ).rejects.toThrow(StorageValidationError);

    await expect(
      readStoredUploadFile(student, ["questions", "..\\secret.webp"], {
        uploadRootDir: tempDir,
      }),
    ).rejects.toThrow(StorageValidationError);
  });
});
