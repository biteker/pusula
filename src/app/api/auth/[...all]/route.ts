import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth";
import { extractClientIp, loginRateLimiter } from "@/server/rate-limit";

const baseHandler = toNextJsHandler(auth);

export const GET = baseHandler.GET;

export async function POST(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Hard-block any external sign-up attempts
  if (pathname.includes("/sign-up")) {
    return NextResponse.json(
      { message: "Pusula özel bir aile uygulamasıdır; dışarıdan yeni kayıt kapalıdır." },
      { status: 403 },
    );
  }

  const isSignInAttempt = pathname.includes("/sign-in");
  const clientIp = extractClientIp(request.headers);

  if (isSignInAttempt) {
    const check = loginRateLimiter.check(clientIp);
    if (!check.allowed) {
      const minutes = Math.ceil(check.retryAfterSeconds / 60);
      return NextResponse.json(
        {
          message: `Çok fazla hatalı giriş denemesi yapıldı. Lütfen ${minutes} dakika sonra tekrar deneyin.`,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(check.retryAfterSeconds),
          },
        },
      );
    }
  }

  const response = await baseHandler.POST(request);

  if (isSignInAttempt) {
    if (response.status >= 400) {
      loginRateLimiter.recordFailure(clientIp);
    } else {
      loginRateLimiter.reset(clientIp);
    }
  }

  return response;
}
