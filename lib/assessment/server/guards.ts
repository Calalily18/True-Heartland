import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { env } from "./env";

/** Cloudflare Turnstile: checks the token the widget gave the browser. */
export async function verifyCaptcha(token: unknown, ip: string | null): Promise<boolean> {
  if (typeof token !== "string" || !token || token.length > 2048) return false;
  const form = new URLSearchParams({ secret: env.turnstileSecret(), response: token });
  if (ip) form.set("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", body: form, signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export const RATE_LIMIT = { attempts: 5, windowSeconds: 3600 };

/** Counts one submit for this visitor. The IP is hashed with a secret; the raw address is never stored. */
export async function withinRateLimit(ip: string | null): Promise<boolean> {
  const ipHash = createHmac("sha256", env.hashSecret()).update(ip ?? "unknown").digest("base64url");
  const { data, error } = await db().rpc("record_submission_attempt", {
    p_ip_hash: ipHash, p_limit: RATE_LIMIT.attempts, p_window_seconds: RATE_LIMIT.windowSeconds,
  });
  if (error) throw new Error(`rate limit: ${error.message}`);
  return data === true;
}

/** Result-page token: 192 random bits, URL-safe. */
export const newToken = () => randomBytes(24).toString("base64url");

/** First address in x-forwarded-for, which Vercel sets. */
export function clientIp(headers: Headers): string | null {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || null;
}

/** Constant-time check of an `Authorization: Bearer <secret>` header. */
export function hasBearer(headers: Headers, secret: string): boolean {
  const got = Buffer.from(headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}
