// 登入憑證（JWT）的簽發與驗證。proxy.ts 也會用到，所以這裡不能 import "server-only" 或 next/headers。
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "loomia_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET 未設定，請檢查 .env.local");
  return new TextEncoder().encode(secret);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function signSessionToken(userId: string) {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

/** 驗證成功回傳使用者 id 與簽發時間（秒）；過期、竄改或格式錯誤回傳 null。 */
export async function verifySessionToken(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.uid !== "string") return null;
    return { uid: payload.uid, issuedAt: payload.iat ?? 0 };
  } catch {
    return null;
  }
}
