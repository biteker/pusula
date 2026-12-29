import { NextResponse, type NextRequest } from "next/server";
import { getOptionalSession } from "@/server/session";
import { ForbiddenError } from "@/domain/rbac/permissions";
import { readStoredUploadFile, StorageValidationError } from "@/server/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const actor = await getOptionalSession();
  if (!actor) {
    return NextResponse.json(
      { message: "Yetkisiz erişim." },
      { status: 401 },
    );
  }

  try {
    const { path: pathSegments } = await context.params;
    const { buffer, contentType } = await readStoredUploadFile(
      actor,
      pathSegments,
    );

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ message: err.message }, { status: 403 });
    }
    if (err instanceof StorageValidationError) {
      return NextResponse.json(
        { message: err.message },
        { status: err.statusCode },
      );
    }
    return NextResponse.json(
      { message: "Görsel okunamadı." },
      { status: 500 },
    );
  }
}
