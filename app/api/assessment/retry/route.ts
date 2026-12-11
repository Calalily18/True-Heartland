import { NextResponse, type NextRequest } from "next/server";
import { env, NotConfiguredError } from "@/lib/assessment/server/env";
import { hasBearer } from "@/lib/assessment/server/guards";
import { retryOpenSteps } from "@/lib/assessment/server/steps";

export const maxDuration = 60;

/**
 * GET /api/assessment/retry: the daily Vercel cron (vercel.json).
 * Vercel sends `Authorization: Bearer $CRON_SECRET`; anything else gets 401.
 */
export async function GET(req: NextRequest) {
  let secret: string;
  try {
    secret = env.cronSecret();
  } catch (e) {
    if (e instanceof NotConfiguredError) return NextResponse.json({ ok: false, error: "not configured" }, { status: 500 });
    throw e;
  }
  if (!hasBearer(req.headers, secret)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, ...(await retryOpenSteps()) });
  } catch (e) {
    console.error("assessment retry failed", e instanceof Error ? e.message : "");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
