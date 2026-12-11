import nodemailer from "nodemailer";
import content from "../content.json";
import { db } from "./db";
import { env, siteUrl } from "./env";
import type { Contact, Evaluation } from "./evaluate";
import { clickupTask, prospectEmail, teamEmail, withoutPhoneField, type Email, type Saved } from "./messages";

export const STEPS = ["email_prospect", "clickup_lead", "notify_team"] as const;
export type Step = (typeof STEPS)[number];
export const MAX_ATTEMPTS = 5;

interface SubmissionRow {
  id: string; token: string; name: string; company: string; phone: string; email: string; result: Evaluation;
}

const resultLink = (token: string) => `${siteUrl()}/assessment/result/${token}`;

async function sendMail(m: Email) {
  const g = env.gmail();
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true, auth: { user: g.user, pass: g.pass },
    connectionTimeout: 10_000, socketTimeout: 20_000,
  });
  await transport.sendMail({ from: g.from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html });
}

async function postClickupTask(listId: string, token: string, task: unknown) {
  return fetch(`https://api.clickup.com/api/v2/list/${encodeURIComponent(listId)}/task`, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify(task),
    signal: AbortSignal.timeout(15_000),
  });
}

async function createClickupTask(saved: Saved) {
  const c = env.clickup();
  const task = clickupTask(saved, c.assignees);
  let res = await postClickupTask(c.listId, c.token, task);
  let body = res.ok ? "" : (await res.text()).slice(0, 300);
  // ClickUp rejects phone numbers it considers invalid (FIELD_016). The number is also in the
  // description, so create the lead without the phone field rather than lose it.
  if (res.status === 400 && body.includes("FIELD_016")) {
    res = await postClickupTask(c.listId, c.token, withoutPhoneField(task));
    body = res.ok ? "" : (await res.text()).slice(0, 300);
  }
  // ClickUp's error body names the problem (field, list, auth); it never echoes our payload's values back.
  if (!res.ok) throw new Error(`ClickUp ${res.status}: ${body}`);
}

async function perform(step: Step, row: SubmissionRow) {
  const contact: Contact = { name: row.name, company: row.company, phone: row.phone, email: row.email };
  const saved: Saved = { contact, result: row.result, link: resultLink(row.token) };
  if (step === "email_prospect") return sendMail(prospectEmail(saved, env.gmail().bookingUrl, content.result.prospectSubject));
  if (step === "notify_team") return sendMail(teamEmail(saved, env.gmail().team, content.email.subject));
  return createClickupTask(saved);
}

/** Error text for the database: short, and with any dollar-looking figures masked, just in case. */
const cleanError = (e: unknown) =>
  (e instanceof Error ? e.message : String(e)).replace(/\$\s?[\d,.]+[KkMm]?/g, "$…").slice(0, 500);

/** Runs one step once and records the outcome. Never throws. Returns true when the step is done. */
export async function runStep(row: SubmissionRow, step: Step, attemptsSoFar: number): Promise<boolean> {
  const attempts = attemptsSoFar + 1;
  try {
    await perform(step, row);
    const now = new Date().toISOString();
    await db().from("submission_steps")
      .update({ status: "done", attempts, last_error: null, done_at: now, updated_at: now })
      .eq("submission_id", row.id).eq("step", step);
    return true;
  } catch (e) {
    const now = new Date().toISOString();
    await db().from("submission_steps")
      .update({ status: "failed", attempts, last_error: cleanError(e), updated_at: now })
      .eq("submission_id", row.id).eq("step", step);
    if (attempts >= MAX_ATTEMPTS) {
      await db().from("assessment_submissions").update({ needs_attention_at: now }).eq("id", row.id);
    }
    console.error(`assessment step ${step} failed for submission ${row.id} (attempt ${attempts})`);
    return false;
  }
}

const ROW_COLUMNS = "id, token, name, company, phone, email, result";

/** All three steps for a new submission, run right after the response is sent. */
export async function runNewSubmission(submissionId: string) {
  const { data, error } = await db().from("assessment_submissions").select(ROW_COLUMNS).eq("id", submissionId).single();
  if (error || !data) return console.error(`assessment: could not load submission ${submissionId}`);
  for (const step of STEPS) await runStep(data as SubmissionRow, step, 0);
}

/** The daily job: retries steps that failed, or never ran, up to MAX_ATTEMPTS. */
export async function retryOpenSteps(limit = 50) {
  // Leave steps from the last 10 minutes alone: their first run may still be in progress.
  const before = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data, error } = await db().from("submission_steps")
    .select(`step, attempts, submission:assessment_submissions(${ROW_COLUMNS})`)
    .in("status", ["pending", "failed"]).lt("attempts", MAX_ATTEMPTS).lt("updated_at", before)
    .order("created_at", { ascending: true }).limit(limit);
  if (error) throw new Error(`retry query: ${error.message}`);
  let done = 0, failed = 0;
  for (const s of data ?? []) {
    const row = s.submission as unknown as SubmissionRow | null;
    if (!row) continue;
    if (await runStep(row, s.step as Step, s.attempts)) done++; else failed++;
  }
  // Old rate-limit windows are no longer needed.
  await db().from("submission_rate_limits").delete().lt("window_start", new Date(Date.now() - 86_400_000).toISOString());
  return { tried: (data ?? []).length, done, failed };
}
