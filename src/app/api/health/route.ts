import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/services/health-service";

export async function GET() {
  try {
    const status = await checkDatabaseHealth();
    return NextResponse.json({
      status: "healthy",
      service: "pusula-family",
      ...status,
    });
  } catch {
    return NextResponse.json(
      { status: "unhealthy", service: "pusula-family" },
      { status: 503 },
    );
  }
}
