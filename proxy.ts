import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions, signSessionToken, verifySessionToken } from "@/lib/session-token";

// 有在使用就自動延長登入：憑證簽發超過一天，就重新簽一張 30 天的（不必每個請求都重簽）
const RENEW_AFTER_SECONDS = 60 * 60 * 24;

export async function proxy(request: NextRequest) {
  const response = NextResponse.next();
  // 只在一般開頁面（GET）時延長；Server Action 是 POST，避免和「登出」刪除 cookie 撞在同一個回應
  if (request.method !== "GET") return response;

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return response;

  const ageSeconds = Date.now() / 1000 - session.issuedAt;
  if (ageSeconds > RENEW_AFTER_SECONDS) {
    response.cookies.set(SESSION_COOKIE, await signSessionToken(session.uid), sessionCookieOptions());
  }
  return response;
}

export const config = {
  // 只處理頁面請求：排除 API、靜態檔、圖片最佳化與 public 裡的圖檔
  matcher: ["/((?!api|_next/static|_next/image|brand/|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)"],
};
