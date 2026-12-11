import { after, NextResponse, type NextRequest } from "next/server";
import content from "@/lib/assessment/content.json";
import questions from "@/lib/assessment/questions.json";
import type { Question } from "@/lib/assessment/scoring";
import { db } from "@/lib/assessment/server/db";
import { missingSettings, NotConfiguredError } from "@/lib/assessment/server/env";
import { evaluate, parseSubmission, type Content } from "@/lib/assessment/server/evaluate";
import { clientIp, newToken, verifyCaptcha, withinRateLimit } from "@/lib/assessment/server/guards";
import { publicResult } from "@/lib/assessment/server/publicResult";
import { runNewSubmission, STEPS } from "@/lib/assessment/server/steps";

const qs = questions as unknown as Question[];
const MAX_BODY = 64 * 1024;

const fail = (status: number, error: string, fields?: Record<string, string>) =>
  NextResponse.json({ ok: false, error, ...(fields ? { fields } : {}) }, { status });

/**
 * POST /api/assessment/submit
 * Body: { answers, contact: { name, company, phone, email }, consent: true, captchaToken }
 * Scores on the server, saves first, answers right away, then runs the email and ClickUp steps.
 */
export async function POST(req: NextRequest) {
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return fail(413, "Request too large.");
    let body: unknown;
    try { body = JSON.parse(text); } catch { return fail(400, "Invalid request."); }

    const parsed = parseSubmission(qs, body);
    if (!parsed.ok) return fail(parsed.status, parsed.error, parsed.fields);

    const ip = clientIp(req.headers);
    if (!(await withinRateLimit(ip))) return fail(429, "Too many submissions. Please try again later.");
    if (!(await verifyCaptcha((body as Record<string, unknown>).captchaToken, ip))) {
      return fail(400, "Please complete the spam check and try again.");
    }

    const result = evaluate(qs, content as unknown as Content, parsed.answers);
    const token = newToken();
    const { contact, answers } = parsed;
    const { data, error } = await db().from("assessment_submissions").insert({
      token, name: contact.name, company: contact.company, phone: contact.phone, email: contact.email,
      industry: result.industry, revenue_range: result.revenueRange, exit_intent: result.goal,
      score: result.score, tier: result.tier, answers, result, consent_at: new Date().toISOString(),
    }).select("id").single();
    if (error || !data) {
      console.error(`assessment: insert failed: ${error?.code ?? "no row"}`);
      return fail(500, "We couldn't save your results. Please try again.");
    }

    const steps = STEPS.map((step) => ({ submission_id: data.id, step }));
    const { error: stepsError } = await db().from("submission_steps").insert(steps);
    if (stepsError) {
      // Nothing for the retry job to pick up, so flag the row for a person.
      console.error(`assessment: could not queue steps for ${data.id}: ${stepsError.code}`);
      await db().from("assessment_submissions").update({ needs_attention_at: new Date().toISOString() }).eq("id", data.id);
    } else {
      after(() => runNewSubmission(data.id));
    }

    return NextResponse.json({ ok: true, token, result: publicResult(result) });
  } catch (e) {
    if (e instanceof NotConfiguredError) {
      console.error(`assessment: ${e.message}`);
      // Previews (behind Vercel login) list the missing setting names to speed up setup. Never values.
      const names = process.env.VERCEL_ENV === "production" ? undefined : { missing: missingSettings().join(", ") };
      return fail(500, "The assessment is not configured yet.", names);
    }
    console.error("assessment: unexpected error", e instanceof Error ? e.name : "");
    return fail(500, "Something went wrong. Please try again.");
  }
}
