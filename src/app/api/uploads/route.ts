import { NextResponse, type NextRequest } from "next/server";
import { getOptionalSession } from "@/server/session";
import { ForbiddenError } from "@/domain/rbac/permissions";
import {
  saveUploadedQuestionImage,
  StorageValidationError,
} from "@/server/storage";

export async function POST(request: NextRequest) {
  const actor = await getOptionalSession();
  if (!actor) {
    return NextResponse.json(
      { ok: false, message: "Oturum açmanız gerekiyor." },
      { status: 401 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, message: "Yüklenecek görsel seçilmedi." },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const saved = await saveUploadedQuestionImage(
      actor,
      new Uint8Array(arrayBuffer),
    );

    return NextResponse.json({
      ok: true,
      path: saved.relativePath,
      mime: saved.mime,
      sizeBytes: saved.sizeBytes,
    });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: 403 },
      );
    }
    if (err instanceof StorageValidationError) {
      return NextResponse.json(
        { ok: false, message: err.message },
        { status: err.statusCode },
      );
    }
    return NextResponse.json(
      { ok: false, message: "Görsel yüklenirken beklenmeyen bir hata oluştu." },
      { status: 500 },
    );
  }
}
