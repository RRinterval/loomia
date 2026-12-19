import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionCookieOptions, signSessionToken, verifySessionToken } from "./session-token";

export async function createSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await signSessionToken(userId), sessionCookieOptions());
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSessionUserId(): Promise<string | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return session?.uid ?? null;
}
